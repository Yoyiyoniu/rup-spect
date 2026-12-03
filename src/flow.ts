import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { parse } from "yaml"
import { z } from "zod"

import { CliError } from "./errors.js"

const artifactSchema = z.object({
	id: z.string().regex(/^[a-z][a-z0-9-]*$/),
	path: z.string().min(1),
	requires: z.array(z.string()),
	instruction: z.string().min(1),
})

const artifactTypeSchema = z.object({
	id: z.string(),
	template: z.string(),
	requires: z.array(z.string()),
	required: z.boolean(),
})

const flowSchema = z.object({
	version: z.literal(1),
	name: z.string().min(1),
	artifacts: z.array(artifactSchema).min(1),
	artifactTypes: z.array(artifactTypeSchema).min(1),
	apply: z.object({ requires: z.array(z.string()) }),
})

export type Flow = z.infer<typeof flowSchema>

export async function loadFlow(root: string, name: string): Promise<Flow> {
	let raw: unknown
	try {
		raw = parse(await readFile(resolve(root, "flows", `${name}.yaml`), "utf8"))
	} catch {
		throw new CliError(`No se pudo leer el flujo ${name}.yaml.`)
	}
	const result = flowSchema.safeParse(raw)
	if (!result.success) {
		throw new CliError(`Flujo inválido: ${result.error.issues[0]?.message ?? "estructura desconocida"}.`)
	}
	const flow = result.data
	const ids = new Set(flow.artifacts.map((artifact) => artifact.id))
	for (const artifact of flow.artifacts) {
		for (const dependency of artifact.requires) {
			if (!ids.has(dependency)) throw new CliError(`El flujo declara una dependencia desconocida: ${dependency}.`)
		}
	}
	const visiting = new Set<string>()
	const visited = new Set<string>()
	const visit = (id: string): void => {
		if (visiting.has(id)) throw new CliError(`El flujo contiene una dependencia circular en ${id}.`)
		if (visited.has(id)) return
		visiting.add(id)
		flow.artifacts.find((artifact) => artifact.id === id)?.requires.forEach(visit)
		visiting.delete(id)
		visited.add(id)
	}
	flow.artifacts.forEach((artifact) => visit(artifact.id))
	return flow
}
