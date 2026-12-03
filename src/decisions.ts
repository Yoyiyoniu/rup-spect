import { readFile, writeFile } from "node:fs/promises"

function escapeText(value: string): string {
	return value.replaceAll("\n", " ").trim()
}

export async function answerDecision(path: string, question: string, answer: string, scope: string): Promise<void> {
	let source = "# Decisiones\n"
	try {
		source = await readFile(path, "utf8")
	} catch {
		// El primer registro crea el archivo.
	}
	const heading = `## ${escapeText(question)}`
	const entry = `${heading}\n\n- Alcance o fuente: ${escapeText(scope)}\n- Respuesta: ${escapeText(answer)}\n`
	const existingStart = source.indexOf(heading)
	if (existingStart >= 0) {
		const nextHeading = source.indexOf("\n## ", existingStart + heading.length)
		const existingEntry = source.slice(existingStart, nextHeading < 0 ? source.length : nextHeading)
		if (existingEntry.includes(`- Alcance o fuente: ${escapeText(scope)}`) && existingEntry.includes("- Respuesta:")) return
	}
	await writeFile(path, `${source.trimEnd()}\n\n${entry}`, "utf8")
}
