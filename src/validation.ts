import { readFile } from "node:fs/promises"
import { join, relative } from "node:path"
import { parse } from "yaml"
import { z } from "zod"

import { markdownFiles, readMarkdown } from "./documents.js"
import { getTraceability, indexArtifacts } from "./traceability.js"
import type { Workspace } from "./workspace.js"

const severityValues = ["bloqueo", "aviso", "revision-manual"] as const

export type Finding = {
	code: string
	severity: (typeof severityValues)[number]
	path: string
	location: string
	message: string
}

export type ValidationReport = {
	valid: boolean
	findings: Finding[]
}

const artifactMetadataSchema = z.object({
	id: z.string().regex(/^[a-z][a-z0-9-]*$/),
	type: z.enum(["vision", "use-case", "glossary", "supplementary", "analysis", "design"]),
	title: z.string().min(1),
	status: z.enum(["draft", "review", "approved"]),
})

export function sortFindings(findings: Finding[]): Finding[] {
	return findings.sort((left, right) => `${left.path}\0${left.location}\0${left.code}`.localeCompare(`${right.path}\0${right.location}\0${right.code}`))
}

export function finding(code: string, severity: Finding["severity"], path: string, location: string, message: string): Finding {
	return { code, severity, path, location, message }
}

export function hasBlockingFindings(findings: Finding[]): boolean {
	return findings.some((item) => item.severity === "bloqueo")
}

export function report(findings: Finding[], strict = false): ValidationReport {
	const ordered = sortFindings(findings)
	return { valid: !hasBlockingFindings(ordered) && !(strict && ordered.some((item) => item.severity === "aviso")), findings: ordered }
}

export async function validateWorkspace(workspace: Workspace): Promise<ValidationReport> {
	const findings: Finding[] = []
	try {
		const rawConfig = parse(await readFile(join(workspace.root, "config.yaml"), "utf8"))
		const configResult = z.object({ schemaVersion: z.literal(1), flow: z.string().min(1) }).safeParse(rawConfig)
		if (!configResult.success) {
			for (const issue of configResult.error.issues) {
				findings.push(finding(issue.path[0] === "schemaVersion" ? "SCHEMA_VERSION" : "CONFIG_SCHEMA", "bloqueo", "rup/config.yaml", issue.path.join("."), issue.message))
			}
		}
	} catch {
		findings.push(finding("CONFIG_READ", "bloqueo", "rup/config.yaml", "", "No se pudo leer la configuración YAML."))
	}
	const index = await indexArtifacts(workspace)
	findings.push(...index.findings)
	for (const path of await markdownFiles(join(workspace.root, "artifacts"))) {
		const relativePath = relative(workspace.projectRoot, path)
		try {
			const { metadata } = await readMarkdown(path)
			const result = artifactMetadataSchema.safeParse(metadata)
			if (!result.success) {
				for (const issue of result.error.issues) {
					findings.push(finding("ARTIFACT_SCHEMA", "bloqueo", relativePath, issue.path.join("."), issue.message))
				}
				continue
			}
			if (result.data.status === "review") {
				findings.push(finding("ARTIFACT_REVIEW", "aviso", relativePath, "status", "El artefacto necesita revisión humana antes de aprobarlo."))
			}
		} catch {
			findings.push(finding("ARTIFACT_READ", "bloqueo", relativePath, "", "No se pudo leer el artefacto Markdown."))
		}
	}
	return report(findings)
}

export async function validateChange(workspace: Workspace, changeId: string): Promise<ValidationReport> {
	const [workspaceReport, traceability] = await Promise.all([
		validateWorkspace(workspace),
		getTraceability(workspace, changeId),
	])
	return report([...workspaceReport.findings, ...traceability.report.findings])
}
