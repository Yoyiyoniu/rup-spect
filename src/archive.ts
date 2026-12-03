import { existsSync } from "node:fs"
import { cp, lstat, mkdir, realpath, rename, rm, writeFile } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import { stringify } from "yaml"

import { CliError } from "./errors.js"
import { getChangeStatus, locateChange } from "./status.js"
import { isPathInside } from "./workspace.js"
import type { Workspace } from "./workspace.js"

function safePath(base: string, candidate: string): string {
	const resolved = resolve(base, candidate)
	if (!isPathInside(base, resolved)) throw new CliError("Una ruta del cambio queda fuera del espacio permitido.")
	return resolved
}

async function assertSafeTarget(root: string, target: string): Promise<void> {
	let current = target
	const missing: string[] = []
	while (!existsSync(current)) {
		missing.push(current)
		const parent = dirname(current)
		if (parent === current) break
		current = parent
	}
	const resolvedRoot = await realpath(root)
	const resolvedExisting = await realpath(current)
	if (!isPathInside(resolvedRoot, resolvedExisting)) {
		throw new CliError("Un destino del cambio sale de rup/ mediante un enlace simbólico.")
	}
	if ((await lstat(current)).isSymbolicLink()) {
		throw new CliError("Un destino del cambio es un enlace simbólico; reemplázalo por una ruta segura.")
	}
	if (!isPathInside(resolvedRoot, resolve(target))) throw new CliError("Un destino queda fuera de rup/.")
	for (const path of missing) {
		if (!isPathInside(resolvedRoot, path)) throw new CliError("Un destino queda fuera de rup/.")
	}
}

type RestoreEntry = {
	target: string
	backup?: string
	created: boolean
}

export async function archiveChange(workspace: Workspace, id: string): Promise<string> {
	const location = await locateChange(workspace, id)
	if (location.archived) throw new CliError("El cambio ya está archivado.")
	const status = await getChangeStatus(workspace, id)
	if (status.state !== "applied" || status.findings.some((item) => item.severity === "bloqueo")) {
		throw new CliError("El cambio debe estar aplicado, sin tareas pendientes ni bloqueos.")
	}
	const affected = location.metadata.affectedArtifacts ?? []
	const date = new Date().toISOString().slice(0, 10)
	const archiveDirectory = join(workspace.root, "changes", "archive", `${date}-${id}`)
	if (existsSync(archiveDirectory)) throw new CliError("Ya existe un archivo para este cambio y fecha.")
	const staging = join(workspace.root, `.archive-${id}-${process.pid}.tmp`)
	const backup = join(workspace.root, `.backup-${id}-${process.pid}.tmp`)
	await mkdir(staging, { recursive: true })
	await mkdir(backup, { recursive: true })
	const restore: RestoreEntry[] = []
	let archiveCreated = false
	try {
		for (const item of affected) {
			const delta = safePath(location.directory, item.delta)
			const target = safePath(workspace.root, item.target)
			const stagedTarget = safePath(staging, item.target)
			await assertSafeTarget(workspace.root, target)
			await mkdir(dirname(stagedTarget), { recursive: true })
			await cp(delta, stagedTarget)
			if (existsSync(target)) {
				await mkdir(dirname(safePath(backup, item.target)), { recursive: true })
				await cp(target, safePath(backup, item.target), { recursive: true })
			}
		}
		await cp(location.directory, join(staging, "change"), { recursive: true })
		await writeFile(join(staging, "change", "change.yaml"), stringify({ ...location.metadata, state: "archived" }), "utf8")
		for (const item of affected) {
			const target = safePath(workspace.root, item.target)
			await assertSafeTarget(workspace.root, target)
			await mkdir(dirname(target), { recursive: true })
			const entry: RestoreEntry = { target, created: !existsSync(target) }
			if (!entry.created) {
				entry.backup = join(staging, `old-${restore.length}`)
				await rename(target, entry.backup)
			}
			restore.push(entry)
			await rename(safePath(staging, item.target), target)
			if (process.env.RUPSPEC_TEST_ARCHIVE_FAIL === "1") throw new Error("Fallo inducido de archivo")
		}
		await rename(join(staging, "change"), archiveDirectory)
		archiveCreated = true
		if (process.env.RUPSPEC_TEST_ARCHIVE_REMOVE_FAIL === "1") {
			await rm(join(location.directory, "proposal.md"))
			throw new Error("Fallo inducido al retirar el cambio")
		}
		await rm(location.directory, { recursive: true })
		return archiveDirectory
	} catch (error) {
		const rollbackErrors: unknown[] = []
		try {
			if (archiveCreated) {
				await cp(archiveDirectory, location.directory, { recursive: true })
				await writeFile(join(location.directory, "change.yaml"), stringify(location.metadata), "utf8")
			}
			if (archiveCreated && existsSync(archiveDirectory)) await rm(archiveDirectory, { recursive: true, force: true })
			for (const entry of restore.reverse()) {
				if (existsSync(entry.target)) await rm(entry.target, { recursive: true, force: true })
				if (entry.backup && existsSync(entry.backup)) await rename(entry.backup, entry.target)
			}
		} catch (rollbackError) {
			rollbackErrors.push(rollbackError)
		}
		if (rollbackErrors.length > 0) throw new AggregateError([error, ...rollbackErrors], "El archivo y su restauración fallaron.")
		throw error
	} finally {
		await rm(staging, { recursive: true, force: true })
		await rm(backup, { recursive: true, force: true })
	}
}
