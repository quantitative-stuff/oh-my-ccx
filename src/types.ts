// ── Shared Types ──

/** Tool input for ask_codex */
export interface AskCodexInput {
  prompt: string;
  context_files?: string[];
  model?: string;
  role?: 'reviewer' | 'architect' | 'analyst' | 'general';
}

/** Codex JSONL event types */
export type CodexEventType = 'message' | 'function_call' | 'function_call_output';

export interface CodexEvent {
  type: CodexEventType;
  role?: string;
  content?: string;
  name?: string;
  output?: string;
}

/** Parsed Codex response */
export interface CodexResponse {
  text: string;
  model: string;
  role: string;
  durationMs: number;
  retries: number;
}

/** Error categories */
export enum ErrorCategory {
  CLI_NOT_FOUND = 'CLI_NOT_FOUND',
  AUTH_FAILED = 'AUTH_FAILED',
  MODEL_NOT_FOUND = 'MODEL_NOT_FOUND',
  RATE_LIMITED = 'RATE_LIMITED',
  TIMEOUT = 'TIMEOUT',
  PARSE_ERROR = 'PARSE_ERROR',
  SPAWN_ERROR = 'SPAWN_ERROR',
}

/** Structured error with recovery info */
export interface CodexError {
  category: ErrorCategory;
  message: string;
  recovery: string;
  retryable: boolean;
}

/** Session state (in-memory) */
export interface SessionState {
  callCount: number;
  lastModel: string | null;
  lastError: CodexError | null;
  cliPath: string | null;
  cliVersion: string | null;
}

/** Model fallback chain entry */
export interface ModelEntry {
  id: string;
  label: string;
}

/** CLI detection result */
export interface CliInfo {
  path: string;
  version: string;
}
