import { readdir, readFile } from "node:fs/promises"
import { join, relative } from "node:path"
import { parse } from "yaml"

import { readMarkdown, readTasksFile } from "./documents.js"
import type { Workspace } from "./workspace.js"

export type Inventory = {
	root: string
	flow: string
	artifacts: Array<{
		id: unknown
		type: unknown
		status: unknown
		path: string
	}>
	changes: Array<{
		id: unknown
		state: unknown
		progress: { complete: number; total: number }
	}>
}

export async function getInventory(workspace: Workspace): Promise<Inventory> {
	const artifactsDirectory = join(workspace.root, "artifacts")
	// La validación tolera ausencia; el inventario conserva el error de lectura original.
	const artifactPaths = await readdir(artifactsDirectory, { withFileTypes: true, recursive: true })
	const artifacts = await Promise.all(artifactPaths
		.filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
		.map((entry) => join(entry.parentPath, entry.name))
		.map(async (path) => {
			const { metadata } = await readMarkdown(path)
			return {
				id: metadata.id,
				type: metadata.type,
				status: metadata.status,
				path: relative(workspace.projectRoot, path),
			}
		}))
	const changesDirectory = join(workspace.root, "changes")
	const entries = await readdir(changesDirectory, { withFileTypes: true })
	const changes = await Promise.all(entries
		.filter((entry) => entry.isDirectory() && entry.name !== "archive")
		.map(async (entry) => {
			const path = join(changesDirectory, entry.name)
			const metadata = parse(await readFile(join(path, "change.yaml"), "utf8")) as Record<string, unknown>
			const tasks = await readTasksFile(join(path, "tasks.md"))
			return {
				id: metadata.id ?? entry.name,
				state: metadata.state ?? "draft",
				progress: { complete: tasks.filter((task) => task.done).length, total: tasks.length },
			}
		}))
	return { root: workspace.root, flow: workspace.flow, artifacts, changes }
}
