import { readFile, realpath, stat } from 'node:fs/promises';
import { resolve, isAbsolute } from 'node:path';

const MODEL_REGEX = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const MAX_FILE_SIZE = 5 * 1024 * 1024;   // 5MB per file
const MAX_PROMPT_SIZE = 256 * 1024;       // 256KB prompt
const MAX_TOTAL_CONTEXT = 10 * 1024 * 1024; // 10MB total

/** Validate model name against allowed pattern */
export function validateModelName(model: string): boolean {
  return MODEL_REGEX.test(model);
}

/** Validate and sanitize prompt */
export function validatePrompt(prompt: string): string {
  if (!prompt || typeof prompt !== 'string') {
    throw new Error('Prompt is required and must be a non-empty string');
  }
  if (Buffer.byteLength(prompt, 'utf8') > MAX_PROMPT_SIZE) {
    throw new Error(`Prompt exceeds ${MAX_PROMPT_SIZE / 1024}KB limit`);
  }
  return prompt.trim();
}

/** Validate file path resolves within working directory */
export async function validateFilePath(
  filePath: string,
  workingDir: string,
): Promise<string> {
  const absPath = isAbsolute(filePath)
    ? filePath
    : resolve(workingDir, filePath);

  let realPath: string;
  try {
    realPath = await realpath(absPath);
  } catch {
    throw new Error(`File not found: ${filePath}`);
  }

  const realWorkDir = await realpath(workingDir);
  if (!realPath.startsWith(realWorkDir)) {
    throw new Error(`File path must be within working directory: ${filePath}`);
  }

  return realPath;
}

/** Read file with size limit */
export async function readFileSecure(
  filePath: string,
  workingDir: string,
): Promise<string> {
  const validPath = await validateFilePath(filePath, workingDir);

  const stats = await stat(validPath);
  if (stats.size > MAX_FILE_SIZE) {
    throw new Error(
      `File exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit: ${filePath} (${(stats.size / 1024 / 1024).toFixed(1)}MB)`,
    );
  }

  return readFile(validPath, 'utf8');
}

/** Wrap untrusted file content with delimiters to mitigate prompt injection */
export function wrapFileContent(filePath: string, content: string): string {
  return `--- FILE: ${filePath} ---\n${content}\n--- END FILE ---`;
}

/** Validate total context size */
export function validateTotalContextSize(parts: string[]): void {
  const total = parts.reduce((sum, p) => sum + Buffer.byteLength(p, 'utf8'), 0);
  if (total > MAX_TOTAL_CONTEXT) {
    throw new Error(
      `Total context exceeds ${MAX_TOTAL_CONTEXT / 1024 / 1024}MB limit (${(total / 1024 / 1024).toFixed(1)}MB)`,
    );
  }
}
