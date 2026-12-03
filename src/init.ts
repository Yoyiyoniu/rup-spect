import { existsSync, readFileSync } from "node:fs"
import { mkdir, writeFile } from "node:fs/promises"
import { dirname, resolve, join } from "node:path"
import { stringify } from "yaml"
import { fileURLToPath } from "node:url"

import { CliError } from "./errors.js"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
// skills/ está en la raíz del repo, no en dist/
const skillsRoot = resolve(__dirname, "..", "..", "skills")

const flow = {
	version: 1,
	name: "rup-lite",
	artifacts: [
		{ id: "proposal", path: "proposal.md", requires: [], instruction: "Describe el propósito, alcance y artefactos RUP afectados." },
		{ id: "deltas", path: "deltas/", requires: ["proposal"], instruction: "Declara requisitos ADDED, MODIFIED o REMOVED con escenarios verificables." },
		{ id: "traceability", path: "traceability.yaml", requires: ["proposal", "deltas"], instruction: "Registra vínculos, procedencia y pendientes sin inventar datos." },
		{ id: "tasks", path: "tasks.md", requires: ["deltas", "traceability"], instruction: "Escribe tareas numeradas con verificación observable." },
	],
	artifactTypes: [
		{ id: "vision", template: "vision.md", requires: [], required: false },
		{ id: "use-case", template: "use-case.md", requires: ["vision"], required: true },
		{ id: "glossary", template: "glossary.md", requires: [], required: false },
		{ id: "supplementary", template: "supplementary.md", requires: [], required: false },
		{ id: "analysis", template: "analysis.md", requires: ["use-case"], required: true },
		{ id: "design", template: "design.md", requires: ["analysis"], required: true },
	],
	apply: { requires: ["tasks"] },
}

const artifact = (id: string, type: string, title: string, sections: string[]): string => `---
id: ${id}
type: ${type}
title: ${title}
status: draft
---

# ${title}

${sections.map((section) => `## ${section}\n\n[PENDIENTE: aportar la fuente y el contenido de ${section}. Responsable: usuario.]`).join("\n\n")}
`

const files: Record<string, string> = {
	"config.yaml": stringify({ schemaVersion: 1, flow: "rup-lite" }),
	"flows/rup-lite.yaml": stringify(flow),
	"artifacts/vision.md": artifact("vision", "vision", "Documento de Visión", ["Necesidades y alcance", "Actores", "Características"]),
	"artifacts/glossary.md": artifact("glossary", "glossary", "Glosario", ["Términos"]),
	"artifacts/supplementary.md": artifact("supplementary", "supplementary", "Especificaciones Suplementarias", ["Requisitos no funcionales"]),
	"templates/vision.md": filesTemplate("vision", "Documento de Visión", ["Necesidades y alcance", "Actores", "Características"]),
	"templates/use-case.md": filesTemplate("use-case", "Especificación de Caso de Uso", ["Actores", "Precondiciones", "Flujo básico", "Flujos alternos", "Postcondiciones"]),
	"templates/glossary.md": filesTemplate("glossary", "Glosario", ["Términos"]),
	"templates/supplementary.md": filesTemplate("supplementary", "Especificaciones Suplementarias", ["Requisitos no funcionales"]),
	"templates/analysis.md": filesTemplate("analysis", "Realización de Análisis", ["Caso de uso origen", "Secuencias", "Clases de análisis"]),
	"templates/design.md": filesTemplate("design", "Realización de Diseño", ["Análisis origen", "Secuencias de diseño", "Clases de diseño"]),
	"templates/proposal.md": "# Propuesta\n\n## Por qué\n\n[PENDIENTE: explicar la necesidad. Responsable: usuario.]\n\n## Alcance\n\n[PENDIENTE: identificar los artefactos afectados. Responsable: usuario.]\n",
	"templates/decisions.md": "# Decisiones\n\nRegistra cada pregunta con su alcance, respuesta y fuente. No vuelvas a preguntar una decisión ya respondida para el mismo alcance.\n",
	"templates/traceability.yaml": "links: []\npending: []\n",
	"templates/tasks.md": "# Tareas\n\n- [ ] 1.1 [PENDIENTE: describir una actividad y su verificación.]\n",
}

// Copiar scripts de generación de cada skill
const skillsToCopy = [
	"rup-caso-de-uso",
	"rup-diagrama-dominio",
	"rup-diagrama-secuencias",
	"rup-diagrama-secuencias-diseno",
	"rup-diagrama-estados",
	"rup-diagrama-paquetes",
	"rup-diagrama-despliegue",
	"rup-especificacion-suplementaria",
	"rup-glosario"
]

for (const skill of skillsToCopy) {
	const scriptPath = join(skillsRoot, skill, "scripts", "generar.py")
	if (existsSync(scriptPath)) {
		const relativePath = `scripts/${skill}/generar.py`
		files[relativePath] = readFileSync(scriptPath, "utf8")
	}
}

function filesTemplate(type: string, title: string, sections: string[]): string {
	return artifact(`[PENDIENTE: id-kebab-case]`, type, title, sections)
}

export async function initializeWorkspace(projectRoot: string): Promise<string> {
	const root = resolve(projectRoot, "rup")
	if (existsSync(root)) throw new CliError("El espacio rup/ ya existe; no se reemplazó ningún archivo.")
	await mkdir(resolve(root, "artifacts", "use-cases"), { recursive: true })
	await mkdir(resolve(root, "artifacts", "analysis"), { recursive: true })
	await mkdir(resolve(root, "artifacts", "design"), { recursive: true })
	await mkdir(resolve(root, "changes", "archive"), { recursive: true })
	for (const [path, content] of Object.entries(files)) {
		const destination = resolve(root, path)
		await mkdir(dirname(destination), { recursive: true })
		await writeFile(destination, content, { encoding: "utf8", flag: "wx" })
	}
	return root
}
