import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { createTempDirectory, removeTempDirectory } from "./helpers.js"
import { answerDecision } from "../src/decisions.js"

let directory: string

beforeEach(() => {
	directory = createTempDirectory()
	mkdirSync(join(directory, "rup", "changes", "demo"), { recursive: true })
})

afterEach(() => {
	removeTempDirectory(directory)
})

describe("registro de decisiones", () => {
	it("reutiliza una respuesta existente para el mismo alcance", async () => {
		const path = join(directory, "rup", "changes", "demo", "decisions.md")
		await answerDecision(path, "Actor principal", "Bibliotecario", "entrevista 1")
		await answerDecision(path, "Actor principal", "No debe reemplazar la respuesta", "entrevista 1")

		const content = readFileSync(path, "utf8")
		expect(content.match(/Bibliotecario/g)).toHaveLength(1)
		expect(content).not.toContain("No debe reemplazar")
	})

	it("mantiene separadas respuestas de alcances diferentes", async () => {
		const path = join(directory, "rup", "changes", "demo", "decisions.md")
		await answerDecision(path, "Actor principal", "Bibliotecario", "caso A")
		await answerDecision(path, "Actor principal", "Lector", "caso B")

		expect(readFileSync(path, "utf8")).toContain("Lector")
	})
})
