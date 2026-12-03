import { cpSync, readFileSync, readdirSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { createTempDirectory, removeTempDirectory, runCli } from "./helpers.js"

const example = resolve(fileURLToPath(new URL("../examples/minimal", import.meta.url)))
let directory: string

beforeEach(() => {
	directory = createTempDirectory()
	expect(runCli(["init"], directory).status).toBe(0)
	cpSync(join(example, "artifacts"), join(directory, "rup", "artifacts"), { recursive: true })
	expect(runCli(["new", "change", "ejemplo-consulta"], directory).status).toBe(0)
	cpSync(join(example, "change"), join(directory, "rup", "changes", "ejemplo-consulta"), { recursive: true })
})

afterEach(() => {
	removeTempDirectory(directory)
})

describe("ejemplo mínimo", () => {
	it("propone y archiva la cadena completa partiendo sólo de Visión", () => {
		const id = "ejemplo-consulta"
		expect(runCli(["status", id, "--json"], directory).status).toBe(0)
		const trace = runCli(["trace", id, "--json"], directory)
		expect(trace.status).toBe(0)
		expect(JSON.parse(trace.stdout).links.every((link: { resolved: boolean }) => link.resolved)).toBe(true)
		expect(runCli(["validate", id, "--strict", "--json"], directory).status).toBe(0)
		expect(runCli(["apply", id, "--approved"], directory).status).toBe(0)
		expect(runCli(["task", id, "1.1", "--done"], directory).status).toBe(0)
		expect(runCli(["archive", id], directory).status).toBe(0)

		expect(readFileSync(join(directory, "rup", "artifacts", "design", "consultar-libro.md"), "utf8")).toContain("Diseño ficticio revisado")
		const archived = readdirSync(join(directory, "rup", "changes", "archive"))
		expect(archived).toHaveLength(1)
		expect(readFileSync(join(directory, "rup", "changes", "archive", archived[0]!, "change.yaml"), "utf8")).toContain("state: archived")
		expect(JSON.parse(runCli(["trace", id, "--json"], directory).stdout).coverage.every((item: { missing: string[]; orphaned: boolean }) => item.missing.length === 0 && !item.orphaned)).toBe(true)
	})
})
