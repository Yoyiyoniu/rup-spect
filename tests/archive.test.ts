import { existsSync, mkdirSync, readFileSync, rmSync, readdirSync, symlinkSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { createTempDirectory, removeTempDirectory, runCli } from "./helpers.js"

let directory: string

beforeEach(() => {
	directory = createTempDirectory()
	expect(runCli(["init"], directory).status).toBe(0)
	expect(runCli(["new", "change", "demo"], directory).status).toBe(0)
})

afterEach(() => {
	removeTempDirectory(directory)
})

function path(file: string): string {
	return join(directory, "rup", "changes", "demo", file)
}

function prepare(complete: boolean): void {
	writeFileSync(path("proposal.md"), "# Propuesta aprobada\n")
	mkdirSync(path("deltas"), { recursive: true })
	writeFileSync(path("deltas/vision.md"), "---\nid: vision\ntype: vision\ntitle: Visión vigente\nstatus: approved\n---\n# Visión actualizada\n")
	writeFileSync(path("deltas/use-case.md"), "---\nid: uc-consultar\ntype: use-case\ntitle: Consultar\nstatus: approved\n---\n# UCS\n")
	writeFileSync(path("deltas/analysis.md"), "---\nid: analysis-consultar\ntype: analysis\ntitle: Análisis\nstatus: approved\n---\n# Análisis\n")
	writeFileSync(path("deltas/design.md"), "---\nid: design-consultar\ntype: design\ntitle: Diseño\nstatus: approved\n---\n# Diseño\n")
	writeFileSync(path("traceability.yaml"), "links:\n  - from: uc-consultar\n    to: vision\n    type: deriva-de\n    source: propuesta\n  - from: analysis-consultar\n    to: uc-consultar\n    type: realiza\n    source: propuesta\n  - from: design-consultar\n    to: analysis-consultar\n    type: refina\n    source: propuesta\npending: []\n")
	writeFileSync(path("tasks.md"), `- [${complete ? "x" : " "}] 1.1 Documentar y validar\n`)
	writeFileSync(path("change.yaml"), readFileSync(path("change.yaml"), "utf8").replace("state: draft", `state: ${complete ? "applied" : "applying"}`).replace("approved: false", "approved: true").replace("affectedArtifacts: []", "affectedArtifacts:\n  - type: vision\n    delta: deltas/vision.md\n    target: artifacts/vision.md\n  - type: use-case\n    delta: deltas/use-case.md\n    target: artifacts/use-cases/consultar.md\n  - type: analysis\n    delta: deltas/analysis.md\n    target: artifacts/analysis/consultar.md\n  - type: design\n    delta: deltas/design.md\n    target: artifacts/design/consultar.md"))
}

describe("rupspec archive", () => {
	it("completa el recorrido documentado desde propuesta hasta archivo", () => {
		writeFileSync(path("proposal.md"), "# Propuesta\n\nActualizar Visión.\n")
		writeFileSync(path("deltas/vision.md"), "---\nid: vision\ntype: vision\ntitle: Visión\nstatus: approved\n---\n# Visión\n")
		writeFileSync(path("traceability.yaml"), "links: []\npending: []\n")
		writeFileSync(path("tasks.md"), "- [ ] 1.1 Actualizar Visión y validar\n")
		writeFileSync(path("change.yaml"), readFileSync(path("change.yaml"), "utf8").replace("affectedArtifacts: []", "affectedArtifacts:\n  - type: vision\n    delta: deltas/vision.md\n    target: artifacts/vision.md"))

		expect(runCli(["status", "demo", "--json"], directory).status).toBe(0)
		expect(runCli(["apply", "demo", "--approved"], directory).status).toBe(0)
		expect(runCli(["task", "demo", "1.1", "--done"], directory).status).toBe(0)
		expect(runCli(["validate", "demo", "--strict", "--json"], directory).status).toBe(0)
		expect(runCli(["archive", "demo"], directory).status).toBe(0)
		expect(readFileSync(join(directory, "rup", "artifacts", "vision.md"), "utf8")).toContain("status: approved")
	})

	it("rechaza tareas pendientes sin alterar vigentes ni historial", () => {
		prepare(false)
		const before = readFileSync(join(directory, "rup", "artifacts", "vision.md"), "utf8")

		const result = runCli(["archive", "demo"], directory)

		expect(result.status).toBe(1)
		expect(readFileSync(join(directory, "rup", "artifacts", "vision.md"), "utf8")).toBe(before)
		expect(readdirSync(join(directory, "rup", "changes", "archive"))).toHaveLength(0)
	})

	it("actualiza vigentes y conserva el cambio completo en el historial", () => {
		prepare(true)

		const result = runCli(["archive", "demo"], directory)

		expect(result.stderr).toBe("")
		expect(result.status).toBe(0)
		expect(readFileSync(join(directory, "rup", "artifacts", "vision.md"), "utf8")).toContain("Visión actualizada")
		expect(existsSync(path("change.yaml"))).toBe(false)
		const archived = readdirSync(join(directory, "rup", "changes", "archive"))
		expect(archived).toHaveLength(1)
		expect(readFileSync(join(directory, "rup", "changes", "archive", archived[0]!, "tasks.md"), "utf8")).toContain("- [x]")
		expect(readFileSync(join(directory, "rup", "changes", "archive", archived[0]!, "change.yaml"), "utf8")).toContain("state: archived")
	})

	it("restaura byte por byte si falla una escritura", () => {
		prepare(true)
		const before = readFileSync(join(directory, "rup", "artifacts", "vision.md"), "utf8")

		const result = runCli(["archive", "demo"], directory, { RUPSPEC_TEST_ARCHIVE_FAIL: "1" })

		expect(result.status).not.toBe(0)
		expect(readFileSync(join(directory, "rup", "artifacts", "vision.md"), "utf8")).toBe(before)
		expect(existsSync(path("change.yaml"))).toBe(true)
		expect(readdirSync(join(directory, "rup", "changes", "archive"))).toHaveLength(0)
	})

	it("rechaza un enlace de destino que sale de rup", () => {
		prepare(true)
		const outside = createTempDirectory()
		try {
			const outsideFile = join(outside, "fuera.md")
			writeFileSync(outsideFile, "No modificar\n")
			const target = join(directory, "rup", "artifacts", "vision.md")
			rmSync(target)
			symlinkSync(outsideFile, target)

			const result = runCli(["archive", "demo"], directory)

			expect(result.status).toBe(1)
			expect(readFileSync(outsideFile, "utf8")).toBe("No modificar\n")
		} finally {
			removeTempDirectory(outside)
		}
	})

	it("rechaza bloqueos introducidos después de aplicar", () => {
		prepare(true)
		writeFileSync(path("traceability.yaml"), "links: []\npending:\n  - description: Nueva inconsistencia\n    expected-from: usuario\n    blocking: true\n")

		const result = runCli(["archive", "demo"], directory)

		expect(result.status).toBe(1)
		expect(existsSync(path("change.yaml"))).toBe(true)
		expect(readdirSync(join(directory, "rup", "changes", "archive"))).toHaveLength(0)
	})

	it("elimina destinos nuevos si falla un delta posterior", () => {
		prepare(true)
		writeFileSync(path("change.yaml"), readFileSync(path("change.yaml"), "utf8").replace("artifacts/vision.md", "artifacts/nueva-vision.md"))

		const result = runCli(["archive", "demo"], directory, { RUPSPEC_TEST_ARCHIVE_FAIL: "1" })

		expect(result.status).not.toBe(0)
		expect(existsSync(join(directory, "rup", "artifacts", "nueva-vision.md"))).toBe(false)
		expect(existsSync(join(directory, "rup", "artifacts", "use-cases", "consultar.md"))).toBe(false)
		expect(existsSync(path("change.yaml"))).toBe(true)
	})

	it("restaura el cambio activo si falla el último paso", () => {
		prepare(true)

		const result = runCli(["archive", "demo"], directory, { RUPSPEC_TEST_ARCHIVE_REMOVE_FAIL: "1" })

		expect(result.status).not.toBe(0)
		expect(readFileSync(path("proposal.md"), "utf8")).toBe("# Propuesta aprobada\n")
		expect(existsSync(path("deltas/vision.md"))).toBe(true)
		expect(readFileSync(path("change.yaml"), "utf8")).toContain("state: applied")
		expect(readFileSync(path("change.yaml"), "utf8")).not.toContain("state: archived")
		expect(readdirSync(join(directory, "rup", "changes", "archive"))).toHaveLength(0)
	})

})
