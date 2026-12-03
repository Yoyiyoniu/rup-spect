import { existsSync, realpathSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { dirname, isAbsolute, relative, resolve } from "node:path"
import { parse } from "yaml"
import { z } from "zod"

import { CliError } from "./errors.js"
import { loadFlow } from "./flow.js"

const configSchema = z.object({
	schemaVersion: z.literal(1),
	flow: z.string().min(1),
})

export type Workspace = {
	projectRoot: string
	root: string
	flow: string
}

export function isPathInside(parent: string, candidate: string): boolean {
	const pathFromParent = relative(parent, candidate)
	return pathFromParent === "" || (!pathFromParent.startsWith("..") && !isAbsolute(pathFromParent))
}

export function resolveInside(projectRoot: string, candidate: string): string {
	const resolvedProject = realpathSync(projectRoot)
	const resolvedCandidate = realpathSync(resolve(projectRoot, candidate))
	if (!isPathInside(resolvedProject, resolvedCandidate)) {
		throw new CliError("La ruta queda fuera del proyecto permitido.")
	}
	return resolvedCandidate
}

export function findProjectRoot(cwd: string): string {
	let current = realpathSync(cwd)
	while (true) {
		if (existsSync(resolve(current, "rup"))) return current
		const parent = dirname(current)
		if (parent === current) {
			throw new CliError("No se encontró rup/. Ejecuta rupspec init en la raíz del proyecto.", 2)
		}
		current = parent
	}
}

export async function discoverWorkspace(cwd: string, validate = true): Promise<Workspace> {
	const projectRoot = findProjectRoot(cwd)
	const root = resolveInside(projectRoot, "rup")
	if (!validate) return { projectRoot, root, flow: "unknown" }
	const config = await readConfig(root)
	await loadFlow(root, config.flow)
	return { projectRoot, root, flow: config.flow }
}

async function readConfig(root: string): Promise<{ flow: string }> {
	try {
		const raw = parse(await readFile(resolve(root, "config.yaml"), "utf8"))
		const result = configSchema.safeParse(raw)
		if (!result.success) {
			const issue = result.error.issues[0]
			throw new CliError(`Configuración inválida en rup/config.yaml: ${issue?.path.join(".") ?? "schemaVersion"} debe tener el valor 1 y flow debe ser texto.`)
		}
		return result.data
	} catch (error) {
		if (error instanceof CliError) throw error
		throw new CliError("No se pudo leer rup/config.yaml. Comprueba su contenido YAML.", 1)
	}
}
