import type { CodexEvent } from './types.js';

const MAX_STDOUT = 10 * 1024 * 1024; // 10MB cap

/**
 * Parse Codex JSONL output into clean text.
 *
 * Codex outputs one JSON object per line with three event types:
 * - { type: "message", role: "assistant", content: "..." }
 * - { type: "function_call", name: "...", ... }
 * - { type: "function_call_output", output: "..." }
 *
 * We extract assistant message content and ignore tool calls.
 */
export function parseCodexOutput(stdout: string): string {
  if (Buffer.byteLength(stdout, 'utf8') > MAX_STDOUT) {
    stdout = stdout.slice(0, MAX_STDOUT);
  }

  const lines = stdout.split(/\r?\n/).filter(Boolean);
  const textParts: string[] = [];

  for (const line of lines) {
    const event = tryParseLine(line);
    if (!event) continue;

    if (event.type === 'message' && event.role === 'assistant' && event.content) {
      textParts.push(event.content);
    }
  }

  // If we parsed nothing from JSONL, return raw stdout as fallback
  if (textParts.length === 0) {
    return stdout.trim();
  }

  return textParts.join('\n').trim();
}

function tryParseLine(line: string): CodexEvent | null {
  try {
    const obj = JSON.parse(line);
    if (typeof obj === 'object' && obj !== null && typeof obj.type === 'string') {
      return obj as CodexEvent;
    }
    return null;
  } catch {
    return null;
  }
}
