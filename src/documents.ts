import { readdir, readFile } from "node:fs/promises"
import { join } from "node:path"
import { parse } from "yaml"

export type Document = {
	metadata: Record<string, unknown>
	body: string
}

export type Task = {
	id: string
	description: string
	done: boolean
}

export async function readMarkdown(path: string): Promise<Document> {
	const source = await readFile(path, "utf8")
	if (!source.startsWith("---\n")) return { metadata: {}, body: source }
	const end = source.indexOf("\n---\n", 4)
	if (end < 0) return { metadata: {}, body: source }
	return {
		metadata: parse(source.slice(4, end)) as Record<string, unknown>,
		body: source.slice(end + 5),
	}
}

export function readTasks(source: string): Task[] {
	return source.split("\n").flatMap((line) => {
		const match = line.match(/^- \[([ xX])\]\s+([\d.]+)\s+(.+)$/)
		return match ? [{ id: match[2]!, description: match[3]!, done: match[1] !== " " }] : []
	})
}

export async function readTasksFile(path: string): Promise<Task[]> {
	try {
		return readTasks(await readFile(path, "utf8"))
	} catch {
		return []
	}
}

export async function markdownFiles(directory: string): Promise<string[]> {
	try {
		return (await readdir(directory, { withFileTypes: true, recursive: true }))
			.filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
			.map((entry) => join(entry.parentPath, entry.name))
	} catch {
		return []
	}
}
