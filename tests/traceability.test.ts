import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { createTempDirectory, removeTempDirectory, runCli } from "./helpers.js"

let directory: string

beforeEach(() => {
	directory = createTempDirectory()
	expect(runCli(["init"], directory).status).toBe(0)
	const change = join(directory, "rup", "changes", "demo")
	mkdirSync(change, { recursive: true })
	writeFileSync(join(change, "change.yaml"), "version: 1\nid: demo\nflow: rup-lite\nstate: draft\napproved: false\n")
	writeFileSync(join(change, "proposal.md"), "# Propuesta\n")
	writeFileSync(join(change, "tasks.md"), "- [ ] 1.1 Documentar y validar\n")
	writeFileSync(join(change, "traceability.yaml"), "links: []\npending: []\n")
})

afterEach(() => {
	removeTempDirectory(directory)
})

function writeTraceability(content: string): void {
	writeFileSync(join(directory, "rup", "changes", "demo", "traceability.yaml"), content)
}

function createCompleteChain(): void {
	writeFileSync(join(directory, "rup", "artifacts", "use-cases", "consultar.md"), "---\nid: uc-consultar\ntype: use-case\ntitle: Consultar\nstatus: draft\n---\n")
	writeFileSync(join(directory, "rup", "artifacts", "analysis", "consultar.md"), "---\nid: analysis-consultar\ntype: analysis\ntitle: Análisis\nstatus: draft\n---\n")
	writeFileSync(join(directory, "rup", "artifacts", "design", "consultar.md"), "---\nid: design-consultar\ntype: design\ntitle: Diseño\nstatus: draft\n---\n")
	writeTraceability("links:\n  - from: uc-consultar\n    to: vision\n    type: deriva-de\n    source: prueba\n  - from: analysis-consultar\n    to: uc-consultar\n    type: realiza\n    source: prueba\n  - from: design-consultar\n    to: analysis-consultar\n    type: refina\n    source: prueba\npending: []\n")
}

describe("trazabilidad", () => {
	it("resuelve un vínculo válido entre Visión y UCS", () => {
		createCompleteChain()

		const result = runCli(["trace", "demo", "--json"], directory)

		expect(result.status).toBe(0)
		expect(JSON.parse(result.stdout).links[0]).toEqual(expect.objectContaining({ from: "uc-consultar", to: "vision", resolved: true }))
	})

	it("bloquea un destino inexistente con ruta y regla", () => {
		writeTraceability("links:\n  - from: uc-consultar\n    to: no-existe\n    type: deriva-de\n    source: prueba\npending: []\n")

		const result = runCli(["validate", "demo", "--json"], directory)

		expect(result.status).toBe(1)
		expect(JSON.parse(result.stdout).findings).toEqual(expect.arrayContaining([
			expect.objectContaining({ code: "TRACE_TARGET", path: "rup/changes/demo/traceability.yaml", severity: "bloqueo" }),
		]))
	})

	it("señala ambas ubicaciones de un identificador duplicado", () => {
		const duplicate = "---\nid: vision\ntype: vision\ntitle: Duplicado\nstatus: draft\n---\n"
		writeFileSync(join(directory, "rup", "artifacts", "duplicate.md"), duplicate)

		const result = runCli(["validate", "--json"], directory)

		expect(result.status).toBe(1)
		const finding = JSON.parse(result.stdout).findings.find((item: { code: string }) => item.code === "DUPLICATE_ID")
		expect(finding.message).toContain("vision.md")
		expect(finding.message).toContain("duplicate.md")
	})

	it("conserva las referencias al cambiar sólo el título", () => {
		createCompleteChain()
		const useCasePath = join(directory, "rup", "artifacts", "use-cases", "consultar.md")
		writeFileSync(useCasePath, readFileSync(useCasePath, "utf8").replace("Consultar", "Título nuevo"))

		const result = runCli(["trace", "demo", "--json"], directory)

		expect(result.status).toBe(0)
		expect(JSON.parse(result.stdout).links[0].resolved).toBe(true)
	})

	it("detecta un eslabón de análisis ausente y un diseño huérfano", () => {
		const useCase = "---\nid: uc-consultar\ntype: use-case\ntitle: Consultar\nstatus: draft\n---\n"
		const design = "---\nid: design-consultar\ntype: design\ntitle: Diseño\nstatus: draft\n---\n"
		writeFileSync(join(directory, "rup", "artifacts", "use-cases", "consultar.md"), useCase)
		writeFileSync(join(directory, "rup", "artifacts", "design", "consultar.md"), design)
		writeTraceability("links:\n  - from: uc-consultar\n    to: vision\n    type: deriva-de\n    source: prueba\npending: []\n")

		const result = runCli(["trace", "demo", "--json"], directory)

		expect(result.status).toBe(1)
		const output = JSON.parse(result.stdout)
		expect(output.coverage).toEqual(expect.arrayContaining([
			expect.objectContaining({ id: "uc-consultar", missing: ["analysis"] }),
			expect.objectContaining({ id: "design-consultar", orphaned: true }),
		]))
	})

	it("no exige artefactos marcados como opcionales", () => {
		createCompleteChain()

		const result = runCli(["trace", "demo", "--json"], directory)

		expect(result.status).toBe(0)
		expect(JSON.parse(result.stdout).coverage.every((item: { orphaned: boolean }) => !item.orphaned)).toBe(true)
	})

	it("valida la cadena propuesta desde deltas antes de copiarla a vigentes", () => {
		const change = join(directory, "rup", "changes", "demo")
		for (const [name, id, type] of [
			["use-case", "uc-consultar", "use-case"],
			["analysis", "analysis-consultar", "analysis"],
			["design", "design-consultar", "design"],
		] as const) {
			mkdirSync(join(change, "deltas"), { recursive: true })
			writeFileSync(join(change, "deltas", `${name}.md`), `---\nid: ${id}\ntype: ${type}\ntitle: ${name}\nstatus: approved\n---\n`)
		}
		writeFileSync(join(change, "change.yaml"), "version: 1\nid: demo\nflow: rup-lite\nstate: draft\napproved: false\naffectedArtifacts:\n  - type: use-case\n    delta: deltas/use-case.md\n    target: artifacts/proposed/use-case.md\n  - type: analysis\n    delta: deltas/analysis.md\n    target: artifacts/proposed/analysis.md\n  - type: design\n    delta: deltas/design.md\n    target: artifacts/proposed/design.md\n")
		writeTraceability("links:\n  - from: uc-consultar\n    to: vision\n    type: deriva-de\n    source: propuesta\n  - from: analysis-consultar\n    to: uc-consultar\n    type: realiza\n    source: propuesta\n  - from: design-consultar\n    to: analysis-consultar\n    type: refina\n    source: propuesta\npending: []\n")

		const result = runCli(["trace", "demo", "--json"], directory)

		expect(result.stderr).toBe("")
		expect(result.status).toBe(0)
		expect(JSON.parse(result.stdout).coverage.every((item: { missing: string[] }) => item.missing.length === 0)).toBe(true)
	})

	it("un pendiente bloqueante impide que el cambio esté listo", () => {
		writeTraceability("links: []\npending:\n  - description: Actor no identificado\n    expected-from: entrevista del usuario\n    blocking: true\n")

		const result = runCli(["status", "demo", "--json"], directory)

		expect(result.status).toBe(1)
		expect(JSON.parse(result.stdout).state).toBe("draft")
		expect(JSON.parse(result.stdout).findings).toEqual(expect.arrayContaining([
			expect.objectContaining({ code: "PENDING_BLOCKER" }),
		]))
	})
})
