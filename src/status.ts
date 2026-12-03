import { existsSync } from "node:fs"
import { readdir, readFile, stat } from "node:fs/promises"
import { join } from "node:path"
import { parse } from "yaml"

import { readTasksFile } from "./documents.js"
import { CliError } from "./errors.js"
import { loadFlow } from "./flow.js"
import { validateChange } from "./validation.js"
import type { ValidationReport } from "./validation.js"
import type { Workspace } from "./workspace.js"

export type ChangeMetadata = {
	version: 1
	id: string
	flow: string
	state: "draft" | "ready" | "applying" | "applied" | "archived"
	approved: boolean
	affectedArtifacts?: Array<{ type: string; delta: string; target: string }>
}

export type ChangeLocation = {
	directory: string
	metadata: ChangeMetadata
	archived: boolean
}

export async function locateChange(workspace: Workspace, id: string): Promise<ChangeLocation> {
	const active = join(workspace.root, "changes", id)
	if (existsSync(active)) return { directory: active, metadata: parse(await readFile(join(active, "change.yaml"), "utf8")) as ChangeMetadata, archived: false }
	const archive = join(workspace.root, "changes", "archive")
	const entry = (await readdir(archive)).find((name) => name.endsWith(`-${id}`))
	if (entry) {
		const directory = join(archive, entry)
		return { directory, metadata: parse(await readFile(join(directory, "change.yaml"), "utf8")) as ChangeMetadata, archived: true }
	}
	throw new CliError(`No existe el cambio ${id}.`, 2)
}

async function hasContent(path: string): Promise<boolean> {
	if (!existsSync(path)) return false
	if ((await stat(path)).isDirectory()) return (await readdir(path)).some((name) => name.endsWith(".md"))
	const source = await readFile(path, "utf8")
	return !source.includes("[PENDIENTE:") && source.trim().length > 0
}

export type ChangeStatus = {
	id: string
	state: "draft" | "ready" | "applying" | "applied" | "archived"
	approved: boolean
	artifacts: Array<{ id: string; requires: string[]; status: string }>
	findings: ValidationReport["findings"]
	progress: { complete: number; total: number }
}

export async function getChangeStatus(workspace: Workspace, id: string): Promise<ChangeStatus> {
	const location = await locateChange(workspace, id)
	const flow = await loadFlow(workspace.root, location.metadata.flow)
	const artifacts = await Promise.all(flow.artifacts.map(async (artifact) => ({
		id: artifact.id,
		requires: artifact.requires,
		status: await hasContent(join(location.directory, artifact.path)) ? "done" : "missing",
	})))
	const validation = location.archived ? { valid: true, findings: [] } : await validateChange(workspace, id)
	const isReady = artifacts.every((artifact) => artifact.status === "done") && validation.valid
	let state: ChangeStatus["state"] = isReady ? "ready" : "draft"
	const tasks = await readTasksFile(join(location.directory, "tasks.md"))
	if (location.metadata.state === "applying" || location.metadata.state === "applied") {
		state = !validation.valid ? "draft" : tasks.length > 0 && tasks.every((task) => task.done) ? "applied" : "applying"
	}
	if (location.archived) state = "archived"
	return { id, state, approved: location.metadata.approved, artifacts, findings: validation.findings, progress: { complete: tasks.filter((task) => task.done).length, total: tasks.length } }
}
