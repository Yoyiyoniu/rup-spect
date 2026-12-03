import { readFileSync, writeFileSync } from "node:fs"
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

describe("rupspec validate", () => {
	it("acepta el espacio inicial y devuelve un informe JSON", () => {
		const result = runCli(["validate", "--strict", "--json"], directory)

		expect(result.status).toBe(0)
		expect(JSON.parse(result.stdout)).toEqual({ valid: true, findings: [] })
	})

	it("informa campo y restricción de una versión desconocida", () => {
		writeFileSync(join(directory, "rup", "config.yaml"), "schemaVersion: 99\nflow: rup-lite\n")

		const result = runCli(["validate", "--json"], directory)

		expect(result.status).toBe(1)
		const finding = JSON.parse(result.stdout).findings[0]
		expect(finding).toEqual(expect.objectContaining({ code: "SCHEMA_VERSION", severity: "bloqueo", path: "rup/config.yaml", location: "schemaVersion" }))
	})

	it("conserva los avisos como avisos y sólo falla con ellos en modo estricto", () => {
		const visionPath = join(directory, "rup", "artifacts", "vision.md")
		writeFileSync(visionPath, readFileSync(visionPath, "utf8").replace("status: draft", "status: review"))

		const normal = runCli(["validate", "--json"], directory)
		const strict = runCli(["validate", "--strict", "--json"], directory)

		expect(normal.status).toBe(0)
		expect(strict.status).toBe(1)
		expect(JSON.parse(strict.stdout).findings[0].severity).toBe("aviso")
	})

	it("ordena los hallazgos de manera reproducible", () => {
		writeFileSync(join(directory, "rup", "artifacts", "z.md"), "---\nid: z\ntype: wrong\ntitle: Z\nstatus: draft\n---\n")
		writeFileSync(join(directory, "rup", "artifacts", "a.md"), "---\nid: a\ntype: wrong\ntitle: A\nstatus: draft\n---\n")

		const first = runCli(["validate", "--json"], directory)
		const second = runCli(["validate", "--json"], directory)

		expect(first.stdout).toBe(second.stdout)
		const paths = JSON.parse(first.stdout).findings.map((finding: { path: string }) => finding.path)
		expect(paths).toEqual([...paths].sort())
	})
})
