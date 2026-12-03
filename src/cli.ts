#!/usr/bin/env node

import { existsSync } from "node:fs"
import { resolve } from "node:path"
import { Command } from "commander"

import { CliError } from "./errors.js"
import { installAgent } from "./agents.js"
import { archiveChange } from "./archive.js"
import { approveChange, completeTask } from "./apply.js"
import { createChange, getArtifactInstructions } from "./change.js"
import { getChangeStatus } from "./status.js"
import { getTraceability } from "./traceability.js"
import { initializeWorkspace } from "./init.js"
import { getInventory } from "./inventory.js"
import { validateChange, validateWorkspace } from "./validation.js"
import { discoverWorkspace } from "./workspace.js"

const program = new Command()

program
	.name("rupspec")
	.description("RUPSpec: cambios y trazabilidad RUP en archivos locales")
	.version("0.1.0")

program
	.command("init")
	.description("Inicializa un espacio RUP")
	.option("--directory <ruta>", "Directorio del proyecto", process.cwd())
	.action(async (options: { directory: string }) => {
		const root = await initializeWorkspace(options.directory)
		console.log(`Espacio RUP creado en ${root}`)
	})

program
	.command("list")
	.description("Lista artefactos y cambios")
	.option("--root <ruta>", "Raíz del proyecto")
	.option("--artifacts", "Sólo artefactos")
	.option("--changes", "Sólo cambios")
	.option("--json", "Emite JSON")
	.action(async (options: { root?: string; artifacts?: boolean; changes?: boolean; json?: boolean }) => {
		const requestedRoot = resolve(options.root ?? process.cwd())
		if (!existsSync(requestedRoot)) {
			throw new CliError("La raíz indicada queda fuera del proyecto permitido.")
		}
		const workspace = await discoverWorkspace(requestedRoot)
		const inventory = await getInventory(workspace)
		if (options.artifacts) inventory.changes = []
		if (options.changes) inventory.artifacts = []
		if (options.json) {
			console.log(JSON.stringify(inventory, null, 2))
			return
		}
		console.log(`Raíz: ${workspace.root}`)
		console.log(`Flujo: ${workspace.flow}`)
		for (const artifact of inventory.artifacts) {
			console.log(`${String(artifact.id)} | ${String(artifact.type)} | ${String(artifact.status)}`)
		}
		for (const change of inventory.changes) {
			console.log(`${change.id} | ${change.state} | ${change.progress.complete}/${change.progress.total}`)
		}
	})

program
	.command("validate")
	.description("Valida el espacio o un cambio")
	.argument("[id]", "Cambio que se validará")
	.option("--strict", "Los avisos también impiden el éxito")
	.option("--json", "Emite JSON")
	.action(async (_id: string | undefined, options: { strict?: boolean; json?: boolean }) => {
		const workspace = await discoverWorkspace(process.cwd(), Boolean(_id))
		const result = _id ? await validateChange(workspace, _id) : await validateWorkspace(workspace)
		if (options.json) console.log(JSON.stringify({ ...result, valid: result.valid && !(options.strict && result.findings.some((item) => item.severity === "aviso")) }, null, 2))
		else for (const item of result.findings) console.log(`${item.severity} ${item.code} ${item.path}:${item.location} ${item.message}`)
		const failsStrict = options.strict && result.findings.some((item) => item.severity === "aviso")
		if (!result.valid || failsStrict) process.exitCode = 1
	})

program
	.command("trace")
	.description("Consulta la trazabilidad")
	.argument("[id]", "Cambio que se consultará")
	.option("--json", "Emite JSON")
	.action(async (id: string | undefined, options: { json?: boolean }) => {
		const workspace = await discoverWorkspace(process.cwd())
		if (!id) throw new CliError("Indica el cambio que se consultará.", 2)
		const result = await getTraceability(workspace, id)
		if (options.json) console.log(JSON.stringify(result, null, 2))
		else for (const link of result.links) console.log(`${link.from} -> ${link.to} | ${link.type} | ${link.resolved ? "resuelto" : "roto"}`)
		if (!result.report.valid) process.exitCode = 1
	})

program
	.command("status")
	.description("Consulta el estado de un cambio")
	.argument("<id>", "Cambio que se consultará")
	.option("--json", "Emite JSON")
	.action(async (id: string, options: { json?: boolean }) => {
		const workspace = await discoverWorkspace(process.cwd())
		const output = await getChangeStatus(workspace, id)
		if (options.json) console.log(JSON.stringify(output, null, 2))
		else console.log(`${id}: ${output.state}`)
		if (output.state === "draft") process.exitCode = 1
	})

const newCommand = program.command("new").description("Crea elementos del espacio")
newCommand
	.command("change")
	.description("Crea un cambio RUP")
	.argument("<id>", "Identificador kebab-case")
	.option("--flow <nombre>", "Flujo del cambio")
	.action(async (id: string, options: { flow?: string }) => {
		const workspace = await discoverWorkspace(process.cwd())
		const directory = await createChange(workspace, id, options.flow)
		console.log(`Cambio creado en ${directory}`)
	})

program
	.command("instructions")
	.description("Muestra instrucciones de planeación")
	.argument("<artifact>", "Artefacto del flujo")
	.requiredOption("--change <id>", "Cambio")
	.option("--json", "Emite JSON")
	.action(async (artifact: string, options: { change: string; json?: boolean }) => {
		const workspace = await discoverWorkspace(process.cwd())
		const result = await getArtifactInstructions(workspace, options.change, artifact)
		if (options.json) console.log(JSON.stringify(result, null, 2))
		else console.log(String(result.instruction))
	})

program
	.command("apply")
	.description("Autoriza la aplicación de un cambio")
	.argument("<id>", "Cambio")
	.requiredOption("--approved", "Confirma la aprobación humana")
	.action(async (id: string) => {
		const workspace = await discoverWorkspace(process.cwd())
		await approveChange(workspace, id)
		console.log(`Cambio ${id} autorizado y en aplicación.`)
	})

program
	.command("task")
	.description("Registra una tarea completada")
	.argument("<id>", "Cambio")
	.argument("<taskId>", "Tarea")
	.requiredOption("--done", "Marca como completada")
	.action(async (id: string, taskId: string) => {
		const workspace = await discoverWorkspace(process.cwd())
		await completeTask(workspace, id, taskId)
		console.log(`Tarea ${taskId} completada.`)
	})

program
	.command("archive")
	.description("Archiva un cambio completo")
	.argument("<id>", "Cambio")
	.action(async (id: string) => {
		const workspace = await discoverWorkspace(process.cwd())
		const directory = await archiveChange(workspace, id)
		console.log(`Cambio archivado en ${directory}`)
	})

const agentCommand = program.command("agent").description("Administra integraciones con agentes")
agentCommand
	.command("install")
	.description("Instala instrucciones RUPSpec")
	.argument("<agent>", "opencode o claude-code")
	.option("--yes", "Confirma actualizar archivos administrados")
	.action(async (agent: string, options: { yes?: boolean }) => {
		const files = await installAgent(agent, options.yes ?? false)
		for (const path of files) console.log(path)
	})

try {
	await program.parseAsync()
} catch (error) {
	if (error instanceof CliError) {
		console.error(error.message)
		process.exitCode = error.exitCode
	} else {
		console.error(`No se pudo completar la operación: ${error instanceof Error ? error.message : "error desconocido"}`)
		process.exitCode = 3
	}
}
