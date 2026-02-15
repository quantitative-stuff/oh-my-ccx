import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { CliInfo } from './types.js';

const execFileAsync = promisify(execFile);

let cachedCliInfo: CliInfo | null = null;

/** Detect Codex CLI binary and version. Result is cached. */
export async function detectCli(): Promise<CliInfo | null> {
  if (cachedCliInfo) return cachedCliInfo;

  const path = await findCliBinary();
  if (!path) return null;

  const version = await getCliVersion(path);
  if (!version) return null;

  cachedCliInfo = { path, version };
  return cachedCliInfo;
}

/** Clear cached CLI info (for testing) */
export function clearCliCache(): void {
  cachedCliInfo = null;
}

async function findCliBinary(): Promise<string | null> {
  const isWindows = process.platform === 'win32';
  const cmd = isWindows ? 'where' : 'which';

  try {
    const { stdout } = await execFileAsync(cmd, ['codex'], {
      timeout: 5000,
      env: process.env,
    });
    const firstLine = stdout.trim().split(/\r?\n/)[0];
    return firstLine || null;
  } catch {
    return null;
  }
}

async function getCliVersion(cliPath: string): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync(cliPath, ['--version'], {
      timeout: 5000,
    });
    const version = stdout.trim().split(/\r?\n/)[0];
    return version || 'unknown';
  } catch {
    return 'unknown';
  }
}
