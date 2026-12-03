import { mkdirSync, symlinkSync, writeFileSync } from "node:fs"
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

describe("CLI", () => {
	it("muestra el nombre y los comandos disponibles", () => {
		const result = runCli(["--help"], directory)

		expect(result.status).toBe(0)
		expect(result.stdout).toContain("RUPSpec")
		expect(result.stdout).toContain("init")
		expect(result.stdout).toContain("validate")
	})

	it("impide consultar un proyecto sin inicializar sin crear archivos", () => {
		const result = runCli(["list", "--json"], directory)

		expect(result.status).toBe(2)
		expect(result.stderr).toContain("rupspec init")
		expect(result.stdout).toBe("")
	})

	it("descubre el espacio desde un subdirectorio", () => {
		mkdirSync(join(directory, "rup"), { recursive: true })
		writeFileSync(join(directory, "rup", "config.yaml"), "schemaVersion: 1\nflow: rup-lite\n")
		mkdirSync(join(directory, "rup", "flows"))
		mkdirSync(join(directory, "rup", "artifacts"))
		mkdirSync(join(directory, "rup", "changes"))
		writeFileSync(join(directory, "rup", "flows", "rup-lite.yaml"), "version: 1\nname: rup-lite\nartifacts:\n  - id: proposal\n    path: proposal.md\n    requires: []\n    instruction: Propuesta\nartifactTypes:\n  - id: vision\n    template: vision.md\n    requires: []\n    required: false\napply:\n  requires: [proposal]\n")
		const nested = join(directory, "src", "nested")
		mkdirSync(nested, { recursive: true })

		const result = runCli(["list", "--json"], nested)

		expect(result.status).toBe(0)
		expect(JSON.parse(result.stdout).root).toBe(join(directory, "rup"))
	})

	it("rechaza una versión de esquema no soportada", () => {
		mkdirSync(join(directory, "rup"))
		writeFileSync(join(directory, "rup", "config.yaml"), "schemaVersion: 99\nflow: rup-lite\n")

		const result = runCli(["list", "--json"], directory)

		expect(result.status).toBe(1)
		expect(result.stderr).toContain("schemaVersion")
		expect(result.stderr).toContain("1")
	})

	it("rechaza una ruta que escapa del espacio", () => {
		mkdirSync(join(directory, "rup"))
		writeFileSync(join(directory, "rup", "config.yaml"), "schemaVersion: 1\nflow: rup-lite\n")

		const result = runCli(["list", "--root", "../outside", "--json"], directory)

		expect(result.status).toBe(1)
		expect(result.stderr).toContain("fuera")
	})

	it("rechaza un enlace de la raíz que apunta fuera del proyecto", () => {
		const outside = createTempDirectory()
		try {
			mkdirSync(join(outside, "outside-rup"))
			writeFileSync(join(outside, "outside-rup", "config.yaml"), "schemaVersion: 1\nflow: rup-lite\n")
			symlinkSync(join(outside, "outside-rup"), join(directory, "rup"), "dir")

			const result = runCli(["list", "--json"], directory)

			expect(result.status).toBe(1)
			expect(result.stderr).toContain("fuera")
		} finally {
			removeTempDirectory(outside)
		}
	})
})
