import { existsSync, mkdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { createTempDirectory, removeTempDirectory, runCli } from "./helpers.js"

let directory: string

beforeEach(() => {
	directory = createTempDirectory()
	expect(runCli(["init"], directory).status).toBe(0)
})

afterEach(() => {
	removeTempDirectory(directory)
})

describe("rupspec new change", () => {
	it("crea los artefactos iniciales sin inventar contenido RUP", () => {
		const result = runCli(["new", "change", "agregar-consulta"], directory)

		expect(result.status).toBe(0)
		const change = join(directory, "rup", "changes", "agregar-consulta")
		for (const file of ["change.yaml", "proposal.md", "traceability.yaml", "decisions.md", "tasks.md"]) {
			expect(existsSync(join(change, file)), file).toBe(true)
		}
		expect(existsSync(join(change, "deltas"))).toBe(true)
		expect(readFileSync(join(change, "proposal.md"), "utf8")).toContain("[PENDIENTE:")
		expect(readFileSync(join(change, "change.yaml"), "utf8")).toContain("state: draft")
	})

	it("rechaza duplicados activos y archivados sin sobrescribir", () => {
		expect(runCli(["new", "change", "demo"], directory).status).toBe(0)
		const proposalPath = join(directory, "rup", "changes", "demo", "proposal.md")
		const original = readFileSync(proposalPath, "utf8")

		const active = runCli(["new", "change", "demo"], directory)

		expect(active.status).toBe(1)
		expect(active.stderr).toContain("ya existe")
		expect(readFileSync(proposalPath, "utf8")).toBe(original)

		mkdirSync(join(directory, "rup", "changes", "archive", "2026-01-01-otro"), { recursive: true })
		const archived = runCli(["new", "change", "otro"], directory)
		expect(archived.status).toBe(1)
	})

	it("ofrece instrucciones y dependencias desde el flujo", () => {
		expect(runCli(["new", "change", "demo"], directory).status).toBe(0)

		const result = runCli(["instructions", "tasks", "--change", "demo", "--json"], directory)

		expect(result.status).toBe(0)
		const output = JSON.parse(result.stdout)
		expect(output.id).toBe("tasks")
		expect(output.requires).toEqual(["deltas", "traceability"])
		expect(output.resolvedOutputPath).toContain("tasks.md")
	})
})
