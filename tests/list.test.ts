import { mkdirSync, writeFileSync } from "node:fs"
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

describe("rupspec list", () => {
	it("lista artefactos vigentes con id, tipo y estado", () => {
		const result = runCli(["list", "--artifacts", "--json"], directory)

		expect(result.status).toBe(0)
		const output = JSON.parse(result.stdout)
		expect(output.artifacts).toEqual(expect.arrayContaining([
			expect.objectContaining({ id: "vision", type: "vision", status: "draft" }),
			expect.objectContaining({ id: "glossary", type: "glossary", status: "draft" }),
		]))
	})

	it("muestra el cambio activo con progreso calculado", () => {
		const change = join(directory, "rup", "changes", "demo")
		mkdirSync(change, { recursive: true })
		writeFileSync(join(change, "change.yaml"), "version: 1\nid: demo\nflow: rup-lite\nstate: applying\napproved: true\n")
		writeFileSync(join(change, "tasks.md"), "- [x] 1.1 Primera\n- [ ] 1.2 Segunda\n")

		const result = runCli(["list", "--changes", "--json"], directory)

		expect(result.status).toBe(0)
		expect(JSON.parse(result.stdout).changes).toEqual([
			expect.objectContaining({ id: "demo", state: "applying", progress: { complete: 1, total: 2 } }),
		])
	})

	it("permite seleccionar otro proyecto explícitamente con --root", () => {
		const result = runCli(["list", "--root", directory, "--json"], createTempDirectory())

		expect(result.status).toBe(0)
		expect(JSON.parse(result.stdout).root).toBe(join(directory, "rup"))
	})

	it("presenta los mismos elementos en la salida legible sin decorar el JSON", () => {
		const jsonResult = runCli(["list", "--json"], directory)
		const textResult = runCli(["list"], directory)

		expect(jsonResult.stdout.trim().startsWith("{")).toBe(true)
		for (const artifact of JSON.parse(jsonResult.stdout).artifacts) {
			expect(textResult.stdout).toContain(artifact.id)
			expect(textResult.stdout).toContain(artifact.status)
		}
	})
})
