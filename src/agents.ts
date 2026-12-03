import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"

import { CliError } from "./errors.js"
import { findProjectRoot } from "./workspace.js"

const version = "0.1.0"
const workflows = ["explore", "propose", "apply", "archive"] as const
type Workflow = (typeof workflows)[number]

const instructions: Record<Workflow, string> = {
	explore: "Lee los artefactos y fuentes sin editar. Consulta rupspec list --json y rupspec status <id> --json cuando exista un cambio. Si una ambigüedad cambia alcance o criterios, pregunta y registra la respuesta; no inventes contenido.",
	propose: "Produce solamente planeación. Usa rupspec instructions <artifact> --change <id> --json y rupspec status <id> --json. No implementes ni modifiques artefactos vigentes. Detente al completar la propuesta y espera una nueva petición para aplicar. Ante una ambigüedad material, pregunta antes de decidir.",
	apply: "Exige una petición explícita del usuario y aprobación con rupspec apply <id> --approved. Consulta rupspec status <id> --json antes de trabajar. Realiza las tareas aprobadas, registra cada una con rupspec task <id> <task-id> --done y valida al final. No alteres vigentes directamente.",
	archive: "Consulta rupspec status <id> --json y ejecuta rupspec validate <id> --strict --json. Exige tareas completas y ausencia de bloqueos antes de rupspec archive <id>. Si hay ambigüedad o errores, detente y pide orientación.",
}

const descriptions: Record<Workflow, string> = {
	explore: "Explora artefactos y cambios RUPSpec sin editar nada. Úsala para leer el estado o responder preguntas sobre un cambio RUP.",
	propose: "Planea un cambio RUPSpec (sólo propuesta, sin implementar). Úsala cuando el usuario pida proponer o planear un cambio RUP.",
	apply: "Implementa un cambio RUPSpec aprobado y registra sus tareas.",
	archive: "Archiva un cambio RUPSpec completo y validado.",
}

function skill(workflow: Workflow, agent: string): string {
	// Claude Code: apply/archive modifican el repo, así que sólo se lanzan con /rupspec-<flujo>; $ARGUMENTS recibe el id del cambio
	const claude = agent === "claude-code"
	const modifiesRepo = workflow === "apply" || workflow === "archive"
	const claudeFields = claude ? `argument-hint: [id-del-cambio]\n${modifiesRepo ? "disable-model-invocation: true\n" : ""}` : ""
	const changeLine = claude ? "Cambio: $ARGUMENTS\n\n" : ""
	return `---\nname: rupspec-${workflow}\ndescription: ${descriptions[workflow]}\n${claudeFields}rupspec-version: ${version}\n---\n\n# RUPSpec ${workflow}\n\n${changeLine}${instructions[workflow]}\n\nUsa la salida --json de la CLI como fuente de estado, dependencias y hallazgos. La presencia de tasks.md no basta para considerar un cambio listo.\n`
}

function digest(content: string): string {
	return createHash("sha256").update(content).digest("hex")
}

export async function installAgent(agent: string, confirmed: boolean): Promise<string[]> {
	if (agent !== "opencode" && agent !== "claude-code") throw new CliError("Agente no soportado. Usa opencode o claude-code.", 2)
	const projectRoot = findProjectRoot(process.cwd())
	const base = join(projectRoot, agent === "opencode" ? ".opencode" : ".claude")
	const files = workflows.map((workflow) => ({
		path: join(base, "skills", `rupspec-${workflow}`, "SKILL.md"),
		content: skill(workflow, agent),
	}))
	const manifestPath = join(base, "rupspec-agent.json")
	const manifest = { version, files: files.map((file) => ({ path: file.path, sha256: digest(file.content) })) }
	const exists = files.some((file) => existsSync(file.path)) || existsSync(manifestPath)
	if (exists && !confirmed) throw new CliError("La integración ya existe. Revisa los cambios y usa --yes para actualizarla.")
	if (confirmed && existsSync(manifestPath)) {
		const installed = JSON.parse(await readFile(manifestPath, "utf8")) as { files?: Array<{ path: string; sha256: string }> }
		for (const file of installed.files ?? []) {
			if (existsSync(file.path) && digest(await readFile(file.path, "utf8")) !== file.sha256) {
				throw new CliError(`Hay ediciones locales en ${file.path}; consérvalas antes de actualizar.`)
			}
		}
	}
	for (const file of files) {
		await mkdir(dirname(file.path), { recursive: true })
		await writeFile(file.path, file.content, "utf8")
	}
	await mkdir(base, { recursive: true })
	await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8")
	return files.map((file) => file.path)
}

export async function readInstalledVersion(path: string): Promise<string | null> {
	if (!existsSync(path)) return null
	const manifest = JSON.parse(await readFile(path, "utf8")) as { version?: string }
	return manifest.version ?? null
}
