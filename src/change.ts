import { existsSync } from "node:fs"
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { parse, stringify } from "yaml"

import { CliError } from "./errors.js"
import { loadFlow } from "./flow.js"
import type { Workspace } from "./workspace.js"

export async function createChange(workspace: Workspace, id: string, flowName = workspace.flow): Promise<string> {
	if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new CliError("El identificador debe usar kebab-case.", 2)
	const flow = await loadFlow(workspace.root, flowName)
	const changesDirectory = join(workspace.root, "changes")
	const archived = await readdir(join(changesDirectory, "archive"))
	if (existsSync(join(changesDirectory, id)) || archived.some((name) => name.endsWith(`-${id}`))) {
		throw new CliError(`El cambio ${id} ya existe activo o archivado.`)
	}
	const directory = join(changesDirectory, id)
	await mkdir(join(directory, "deltas"), { recursive: true })
	await writeFile(join(directory, "change.yaml"), stringify({ version: 1, id, flow: flowName, state: "draft", approved: false, affectedArtifacts: [] }), { flag: "wx" })
	for (const [source, destination] of [
		["proposal.md", "proposal.md"],
		["traceability.yaml", "traceability.yaml"],
		["decisions.md", "decisions.md"],
		["tasks.md", "tasks.md"],
	] as const) {
		const content = await readFile(join(workspace.root, "templates", source), "utf8")
		await writeFile(join(directory, destination), content, { flag: "wx" })
	}
	if (!flow.artifacts.some((artifact) => artifact.id === "proposal")) throw new CliError("El flujo no contiene proposal.")
	return directory
}

export async function getArtifactInstructions(workspace: Workspace, changeId: string, artifactId: string): Promise<Record<string, unknown>> {
	const changeDirectory = join(workspace.root, "changes", changeId)
	const metadata = await readFile(join(changeDirectory, "change.yaml"), "utf8")
	const change = parse(metadata) as { flow: string }
	const flow = await loadFlow(workspace.root, change.flow)
	const artifact = flow.artifacts.find((item) => item.id === artifactId)
	if (!artifact) throw new CliError(`El artefacto ${artifactId} no existe en el flujo.`, 2)
	return { ...artifact, resolvedOutputPath: join(changeDirectory, artifact.path), dependencies: artifact.requires }
}
