import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { createTempDirectory, removeTempDirectory, runCli } from "./helpers.js"

let directory: string

beforeEach(() => {
	directory = createTempDirectory()
})

afterEach(() => {
	removeTempDirectory(directory)
})

describe("rupspec init", () => {
	it("crea la estructura RUP sin tocar archivos existentes", () => {
		writeFileSync(join(directory, "README.md"), "Proyecto propio\n")

		const result = runCli(["init"], directory)

		expect(result.status).toBe(0)
		expect(readFileSync(join(directory, "README.md"), "utf8")).toBe("Proyecto propio\n")
		for (const path of [
			"rup/config.yaml",
			"rup/flows/rup-lite.yaml",
			"rup/artifacts/vision.md",
			"rup/artifacts/glossary.md",
			"rup/artifacts/supplementary.md",
			"rup/templates/use-case.md",
			"rup/templates/analysis.md",
			"rup/templates/design.md",
		]) {
			expect(existsSync(join(directory, path)), path).toBe(true)
		}
		expect(existsSync(join(directory, "rup", "changes", "archive"))).toBe(true)
		expect(readFileSync(join(directory, "rup", "artifacts", "vision.md"), "utf8")).toContain("[PENDIENTE:")
	})

	it("no reemplaza una inicialización anterior", () => {
		expect(runCli(["init"], directory).status).toBe(0)
		const configPath = join(directory, "rup", "config.yaml")
		writeFileSync(configPath, "schemaVersion: 1\nflow: personalizado\n")

		const result = runCli(["init"], directory)

		expect(result.status).toBe(1)
		expect(result.stderr).toContain("ya existe")
		expect(readFileSync(configPath, "utf8")).toContain("personalizado")
	})

	it("rechaza un flujo con dependencia circular sin modificarlo", () => {
		expect(runCli(["init"], directory).status).toBe(0)
		const flowPath = join(directory, "rup", "flows", "rup-lite.yaml")
		const original = readFileSync(flowPath, "utf8")
		const circularFlow = original.replaceAll("requires: []", "requires: [tasks]")
		writeFileSync(flowPath, circularFlow)

		const result = runCli(["list", "--json"], directory)

		expect(result.status).toBe(1)
		expect(result.stderr).toContain("circular")
		expect(readFileSync(flowPath, "utf8")).toBe(circularFlow)
	})

	it("rechaza una dependencia de artefacto desconocida", () => {
		expect(runCli(["init"], directory).status).toBe(0)
		const flowPath = join(directory, "rup", "flows", "rup-lite.yaml")
		writeFileSync(flowPath, readFileSync(flowPath, "utf8").replace("- proposal", "- missing"))

		const result = runCli(["list", "--json"], directory)

		expect(result.status).toBe(1)
		expect(result.stderr).toContain("missing")
	})
})
