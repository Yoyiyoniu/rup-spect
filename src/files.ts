import { open, rename } from "node:fs/promises"
import { dirname, join } from "node:path"
import { randomUUID } from "node:crypto"

export async function writeFileAtomic(path: string, content: string): Promise<void> {
	const temporary = join(dirname(path), `.${randomUUID()}.tmp`)
	const handle = await open(temporary, "wx")
	try {
		await handle.writeFile(content, "utf8")
		await handle.sync()
	} finally {
		await handle.close()
	}
	await rename(temporary, path)
}
