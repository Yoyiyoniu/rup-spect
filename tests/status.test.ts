import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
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

function changePath(file: string): string {
	return join(directory, "rup", "changes", "demo", file)
}

function completePlanning(): void {
	writeFileSync(changePath("proposal.md"), "# Propuesta\n\nReduce la espera de consultas.\n")
	mkdirSync(changePath("deltas"), { recursive: true })
	writeFileSync(changePath("deltas/consulta.md"), "## ADDED Requirements\n")
	writeFileSync(changePath("traceability.yaml"), "links: []\npending: []\n")
	writeFileSync(changePath("tasks.md"), "- [x] 1.1 Documentar y validar\n")
}

describe("rupspec status", () => {
	it("no marca listo un cambio con tasks.md y sin deltas", () => {
		const result = runCli(["status", "demo", "--json"], directory)

		expect(result.status).toBe(1)
		const output = JSON.parse(result.stdout)
		expect(output.state).toBe("draft")
		expect(output.artifacts.find((artifact: { id: string }) => artifact.id === "deltas").status).toBe("missing")
	})

	it("calcula ready al satisfacer el cierre transitivo", () => {
		completePlanning()

		const result = runCli(["status", "demo", "--json"], directory)

		expect(result.status).toBe(0)
		expect(JSON.parse(result.stdout).state).toBe("ready")
		expect(JSON.parse(result.stdout).artifacts.every((artifact: { status: string }) => artifact.status === "done")).toBe(true)
	})

	it("conserva applying y deriva applied al completar las tareas", () => {
		completePlanning()
		writeFileSync(changePath("change.yaml"), readFileSync(changePath("change.yaml"), "utf8").replace("state: draft", "state: applying").replace("approved: false", "approved: true"))

		const applying = runCli(["status", "demo", "--json"], directory)
		expect(JSON.parse(applying.stdout).state).toBe("applied")

		writeFileSync(changePath("tasks.md"), "- [ ] 1.1 Pendiente\n")
		const pending = runCli(["status", "demo", "--json"], directory)
		expect(JSON.parse(pending.stdout).state).toBe("applying")
	})

	it("mantiene applying cuando no hay ninguna tarea rastreada", () => {
		completePlanning()
		writeFileSync(changePath("tasks.md"), "# Sin tareas pendientes\n")
		writeFileSync(changePath("change.yaml"), readFileSync(changePath("change.yaml"), "utf8").replace("state: draft", "state: applying").replace("approved: false", "approved: true"))

		const result = runCli(["status", "demo", "--json"], directory)

		expect(JSON.parse(result.stdout).state).toBe("applying")
		expect(JSON.parse(result.stdout).progress).toEqual({ complete: 0, total: 0 })
		expect(runCli(["archive", "demo"], directory).status).toBe(1)
	})

	it("reconoce un cambio archivado cuando ya no existe uno activo", () => {
		rmSync(join(directory, "rup", "changes", "demo"), { recursive: true })
		mkdirSync(join(directory, "rup", "changes", "archive", "2026-01-01-demo"), { recursive: true })
		writeFileSync(join(directory, "rup", "changes", "archive", "2026-01-01-demo", "change.yaml"), "version: 1\nid: demo\nflow: rup-lite\nstate: archived\napproved: true\n")
		writeFileSync(join(directory, "rup", "changes", "archive", "2026-01-01-demo", "proposal.md"), "# Propuesta\n")
		mkdirSync(join(directory, "rup", "changes", "archive", "2026-01-01-demo", "deltas"))
		writeFileSync(join(directory, "rup", "changes", "archive", "2026-01-01-demo", "deltas", "demo.md"), "## ADDED Requirements\n")
		writeFileSync(join(directory, "rup", "changes", "archive", "2026-01-01-demo", "traceability.yaml"), "links: []\npending: []\n")
		writeFileSync(join(directory, "rup", "changes", "archive", "2026-01-01-demo", "tasks.md"), "- [x] 1.1 Hecha\n")

		const result = runCli(["status", "demo", "--json"], directory)

		expect(result.status).toBe(0)
		expect(JSON.parse(result.stdout).state).toBe("archived")
	})
})
