import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { stringify } from "yaml"

import { readTasks } from "./documents.js"
import { CliError } from "./errors.js"
import { writeFileAtomic } from "./files.js"
import { getChangeStatus, locateChange } from "./status.js"
import type { Workspace } from "./workspace.js"

export async function approveChange(workspace: Workspace, id: string): Promise<void> {
	const status = await getChangeStatus(workspace, id)
	if (status.state !== "ready") throw new CliError("El cambio no está listo: resuelve sus dependencias y bloqueos antes de aplicarlo.")
	const location = await locateChange(workspace, id)
	location.metadata.approved = true
	location.metadata.state = "applying"
	await writeFileAtomic(join(location.directory, "change.yaml"), stringify(location.metadata))
}

export async function completeTask(workspace: Workspace, id: string, taskId: string): Promise<void> {
	const location = await locateChange(workspace, id)
	if (location.archived) throw new CliError("Un cambio archivado no se puede modificar.")
	if (!location.metadata.approved) throw new CliError("El cambio necesita aprobación mediante rupspec apply --approved.")
	const path = join(location.directory, "tasks.md")
	const source = await readFile(path, "utf8")
	const tasks = readTasks(source)
	const task = tasks.find((item) => item.id === taskId)
	if (!task) throw new CliError(`No existe la tarea ${taskId}.`, 2)
	const lines = source.split("\n").map((line) => line.startsWith(`- [ ] ${taskId} `) ? line.replace("- [ ]", "- [x]") : line)
	await writeFileAtomic(path, lines.join("\n"))
}
