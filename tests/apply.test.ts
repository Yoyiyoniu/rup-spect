import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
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

function prepare(valid: boolean): void {
	writeFileSync(path("proposal.md"), "# Propuesta aprobada\n")
	mkdirSync(path("deltas"), { recursive: true })
	writeFileSync(path("deltas/demo.md"), "## ADDED Requirements\n")
	writeFileSync(path("traceability.yaml"), valid ? "links: []\npending: []\n" : "links: []\npending:\n  - description: Falta fuente\n    expected-from: usuario\n    blocking: true\n")
	writeFileSync(path("tasks.md"), "- [ ] 1.1 Actualizar UCS y validar\n- [ ] 1.2 Actualizar análisis y validar\n")
}

describe("aplicación", () => {
	it("exige la opción de aprobación explícita", () => {
		prepare(true)

		const result = runCli(["apply", "demo"], directory)

		expect(result.status).not.toBe(0)
		expect(readFileSync(path("change.yaml"), "utf8")).toContain("approved: false")
	})

	it("rechaza aplicar con bloqueos sin tocar vigentes", () => {
		prepare(false)
		const visionBefore = readFileSync(join(directory, "rup", "artifacts", "vision.md"), "utf8")

		const result = runCli(["apply", "demo", "--approved"], directory)

		expect(result.status).toBe(1)
		expect(readFileSync(path("change.yaml"), "utf8")).toContain("state: draft")
		expect(readFileSync(join(directory, "rup", "artifacts", "vision.md"), "utf8")).toBe(visionBefore)
	})

	it("guarda la aprobación y reanuda el progreso", () => {
		prepare(true)
		expect(runCli(["apply", "demo", "--approved"], directory).status).toBe(0)
		expect(readFileSync(path("change.yaml"), "utf8")).toContain("state: applying")

		const completed = runCli(["task", "demo", "1.1", "--done"], directory)
		expect(completed.status).toBe(0)
		expect(readFileSync(path("tasks.md"), "utf8")).toContain("- [x] 1.1")

		const resumed = runCli(["status", "demo", "--json"], directory)
		expect(JSON.parse(resumed.stdout).state).toBe("applying")
		expect(JSON.parse(resumed.stdout).progress).toEqual({ complete: 1, total: 2 })

		expect(runCli(["task", "demo", "1.2", "--done"], directory).status).toBe(0)
		const applied = runCli(["status", "demo", "--json"], directory)
		expect(JSON.parse(applied.stdout).state).toBe("applied")
	})
})
