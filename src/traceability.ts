import { existsSync } from "node:fs"
import { readdir, readFile, stat } from "node:fs/promises"
import { join, relative } from "node:path"
import { parse } from "yaml"
import { z } from "zod"

import { readMarkdown } from "./documents.js"
import { loadFlow } from "./flow.js"
import { locateChange } from "./status.js"
import { finding, report } from "./validation.js"
import type { Finding, ValidationReport } from "./validation.js"
import type { Workspace } from "./workspace.js"

const linkSchema = z.object({
	from: z.string().min(1),
	to: z.string().min(1),
	type: z.enum(["deriva-de", "refina", "realiza", "verifica"]),
	source: z.string().min(1),
})

const traceabilitySchema = z.object({
	links: z.array(linkSchema),
	pending: z.array(z.object({
		description: z.string().min(1),
		"expected-from": z.string().min(1),
		blocking: z.boolean(),
	})),
})

export type Traceability = z.infer<typeof traceabilitySchema>

export type ArtifactIndex = {
	ids: Map<string, string>
	types: Map<string, string>
	findings: Finding[]
}

export type Coverage = Array<{
	id: string
	missing: string[]
	orphaned: boolean
}>

export type TraceabilityResult = {
	links: Array<Traceability["links"][number] & { resolved: boolean }>
	pending: Traceability["pending"]
	coverage: Coverage
	report: ValidationReport
}

export async function indexArtifacts(workspace: Workspace, changeId?: string): Promise<ArtifactIndex> {
	const directories = [{ directory: join(workspace.root, "artifacts"), current: true }]
	if (changeId) {
		const location = await locateChange(workspace, changeId)
		for (const artifact of location.metadata.affectedArtifacts ?? []) {
			directories.push({ directory: join(location.directory, artifact.delta), current: false })
		}
	}
	const entries = (await Promise.all(directories.map(async ({ directory, current }) => {
		try {
			const stats = await stat(directory)
			if (stats.isFile()) return [{ path: directory, current }]
			return (await readdir(directory, { withFileTypes: true, recursive: true }))
				.filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
				.map((entry) => ({ path: join(entry.parentPath, entry.name), current }))
		} catch {
			return []
		}
	}))).flat()
	const ids = new Map<string, string>()
	const types = new Map<string, string>()
	const findings: Finding[] = []
	const locations = new Map<string, string[]>()
	for (const { path, current } of entries) {
		try {
			const { metadata } = await readMarkdown(path)
			if (typeof metadata.id !== "string") continue
			const relativePath = relative(workspace.projectRoot, path)
			if (current) locations.set(metadata.id, [...(locations.get(metadata.id) ?? []), relativePath])
			if (!ids.has(metadata.id)) {
				ids.set(metadata.id, relativePath)
				if (typeof metadata.type === "string") types.set(metadata.id, metadata.type)
			}
		} catch {
			// El validador estructural informa el archivo ilegible.
		}
	}
	for (const [id, paths] of locations) {
		if (paths.length > 1) {
			findings.push(finding("DUPLICATE_ID", "bloqueo", paths[0]!, "id", `El identificador ${id} aparece en ${paths.join(" y ")}.`))
		}
	}
	return { ids, types, findings }
}

export async function readTraceability(path: string): Promise<{ data?: Traceability; findings: Finding[] }> {
	try {
		const result = traceabilitySchema.safeParse(parse(await readFile(path, "utf8")))
		if (!result.success) {
			return { findings: result.error.issues.map((issue) => finding("TRACE_SCHEMA", "bloqueo", path, issue.path.join("."), issue.message)) }
		}
		return { data: result.data, findings: [] }
	} catch {
		return { findings: [finding("TRACE_READ", "bloqueo", path, "", "No se pudo leer la trazabilidad YAML.")] }
	}
}

async function findTraceabilityPath(workspace: Workspace, changeId: string): Promise<string> {
	const active = join(workspace.root, "changes", changeId, "traceability.yaml")
	if (existsSync(active)) return active
	const archive = join(workspace.root, "changes", "archive")
	const entry = (await readdir(archive)).find((name) => name.endsWith(`-${changeId}`))
	return join(archive, entry ?? `missing-${changeId}`, "traceability.yaml")
}

export async function getTraceability(workspace: Workspace, changeId: string): Promise<TraceabilityResult> {
	const path = await findTraceabilityPath(workspace, changeId)
	const relativePath = relative(workspace.projectRoot, path)
	const [{ data, findings }, index] = await Promise.all([readTraceability(path), indexArtifacts(workspace, changeId)])
	const allFindings = [...findings, ...index.findings]
	for (const item of data?.pending ?? []) {
		if (item.blocking) allFindings.push(finding("PENDING_BLOCKER", "bloqueo", relativePath, "pending", `${item.description}. Fuente esperada: ${item["expected-from"]}.`))
	}
	const links = (data?.links ?? []).map((link) => {
		const fromExists = index.ids.has(link.from)
		const toExists = index.ids.has(link.to)
		if (!fromExists) allFindings.push(finding("TRACE_SOURCE", "bloqueo", relativePath, "links.from", `No existe el origen ${link.from}.`))
		if (!toExists) allFindings.push(finding("TRACE_TARGET", "bloqueo", relativePath, "links.to", `No existe el destino ${link.to}.`))
		return { ...link, resolved: fromExists && toExists }
	})

	const changeFlow = (await locateChange(workspace, changeId)).metadata.flow
	const coverage = await getCoverage(workspace, changeFlow, index, data?.links ?? [])
	for (const item of coverage) {
		if (item.missing.length > 0) allFindings.push(finding("TRACE_COVERAGE", "bloqueo", index.ids.get(item.id) ?? relativePath, "coverage", `Faltan relaciones requeridas: ${item.missing.join(", ")}.`))
		if (item.orphaned) allFindings.push(finding("TRACE_ORPHAN", "bloqueo", index.ids.get(item.id) ?? relativePath, "coverage", "El artefacto no tiene una relación de origen."))
	}
	return { links, pending: data?.pending ?? [], coverage, report: report(allFindings) }
}

async function getCoverage(workspace: Workspace, flowName: string, index: ArtifactIndex, links: Traceability["links"]): Promise<Coverage> {
	const flow = await loadFlow(workspace.root, flowName)
	const coverage = []
	for (const [id, type] of index.types) {
		if (["glossary", "supplementary", "vision"].includes(type)) continue
		const missing = flow.artifactTypes
			.filter((artifactType) => artifactType.required && artifactType.requires.includes(type))
			.map((artifactType) => artifactType.id)
			.filter((requiredType) => !links.some((link) => link.to === id && index.types.get(link.from) === requiredType))
		const hasOrigin = links.some((link) => link.from === id)
		coverage.push({ id, missing, orphaned: type !== "use-case" && !hasOrigin })
	}
	return coverage
}
