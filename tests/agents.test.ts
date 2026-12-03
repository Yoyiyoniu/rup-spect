import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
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

describe("integración con agentes", () => {
	it.each(["opencode", "claude-code"])("instala los cuatro flujos para %s", (agent) => {
		const result = runCli(["agent", "install", agent], directory)

		expect(result.status).toBe(0)
		for (const workflow of ["explore", "propose", "apply", "archive"]) {
			const path = join(directory, agent === "opencode" ? ".opencode" : ".claude", "skills", `rupspec-${workflow}`, "SKILL.md")
			const content = readFileSync(path, "utf8")
			expect(content).toContain("rupspec status")
			expect(content).toContain("--json")
		}
		const propose = readFileSync(join(directory, agent === "opencode" ? ".opencode" : ".claude", "skills", "rupspec-propose", "SKILL.md"), "utf8")
		expect(propose).toContain("No implementes")
		expect(propose).toContain("nueva petición")
		expect(propose).toContain("ambigüedad")
	})

	it("en claude-code sólo apply y archive exigen invocación manual y reciben el id del cambio", () => {
		expect(runCli(["agent", "install", "claude-code"], directory).status).toBe(0)
		const read = (workflow: string) => readFileSync(join(directory, ".claude", "skills", `rupspec-${workflow}`, "SKILL.md"), "utf8")

		expect(read("apply")).toContain("disable-model-invocation: true")
		expect(read("archive")).toContain("disable-model-invocation: true")
		expect(read("explore")).not.toContain("disable-model-invocation")
		expect(read("propose")).not.toContain("disable-model-invocation")
		expect(read("apply")).toContain("$ARGUMENTS")
		expect(read("archive")).toContain("$ARGUMENTS")
	})

	it("no reemplaza una edición local aunque se confirme actualizar otra versión", () => {
		expect(runCli(["agent", "install", "opencode"], directory).status).toBe(0)
		const path = join(directory, ".opencode", "skills", "rupspec-propose", "SKILL.md")
		writeFileSync(path, "Edición local\n")
		const manifestPath = join(directory, ".opencode", "rupspec-agent.json")
		const manifest = JSON.parse(readFileSync(manifestPath, "utf8"))
		manifest.version = "0.0.1"
		writeFileSync(manifestPath, JSON.stringify(manifest))

		const result = runCli(["agent", "install", "opencode", "--yes"], directory)

		expect(result.status).toBe(1)
		expect(readFileSync(path, "utf8")).toBe("Edición local\n")
	})

	it("no sobrescribe una integración existente sin confirmación", () => {
		expect(runCli(["agent", "install", "opencode"], directory).status).toBe(0)
		const path = join(directory, ".opencode", "skills", "rupspec-propose", "SKILL.md")
		writeFileSync(path, "Edición local\n")

		const result = runCli(["agent", "install", "opencode"], directory)

		expect(result.status).toBe(1)
		expect(readFileSync(path, "utf8")).toBe("Edición local\n")
	})

	it("actualiza sólo archivos administrados confirmados y conserva archivos ajenos", () => {
		expect(runCli(["agent", "install", "opencode"], directory).status).toBe(0)
		const other = join(directory, ".opencode", "skills", "otra", "SKILL.md")
		mkdirSync(join(directory, ".opencode", "skills", "otra"), { recursive: true })
		writeFileSync(other, "Otra skill\n")

		const result = runCli(["agent", "install", "opencode", "--yes"], directory)

		expect(result.status).toBe(0)
		expect(readFileSync(other, "utf8")).toBe("Otra skill\n")
		expect(existsSync(join(directory, ".opencode", "rupspec-agent.json"))).toBe(true)
	})
})
