import { spawnSync } from "node:child_process"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)))
const cliPath = join(projectRoot, "dist", "src", "cli.js")

export type CliResult = {
	status: number | null
	stdout: string
	stderr: string
}

export function runCli(args: string[], cwd: string, environment: Record<string, string> = {}): CliResult {
	const result = spawnSync(process.execPath, [cliPath, ...args], {
		cwd,
		encoding: "utf8",
		env: { ...process.env, NO_COLOR: "1", ...environment },
	})
	return { status: result.status, stdout: result.stdout, stderr: result.stderr }
}

export function createTempDirectory(): string {
	return mkdtempSync(join(tmpdir(), "rupspec-"))
}

export function removeTempDirectory(directory: string): void {
	rmSync(directory, { recursive: true, force: true })
}
