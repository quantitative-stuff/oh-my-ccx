import { ErrorCategory, type CodexError } from './types.js';

/** Classify an error from Codex CLI execution into a structured CodexError */
export function classifyError(
  error: unknown,
  stderr: string,
  exitCode: number | null,
): CodexError {
  const msg = error instanceof Error ? error.message : String(error);
  const combined = `${msg}\n${stderr}`.toLowerCase();

  // CLI not found (ENOENT)
  if (combined.includes('enoent') || combined.includes('not found') || combined.includes('not recognized')) {
    return {
      category: ErrorCategory.CLI_NOT_FOUND,
      message: 'Codex CLI not found on PATH',
      recovery: 'Install Codex CLI: npm install -g @openai/codex',
      retryable: false,
    };
  }

  // Auth failed
  if (combined.includes('api key') || combined.includes('unauthorized') || combined.includes('401') || combined.includes('authentication')) {
    return {
      category: ErrorCategory.AUTH_FAILED,
      message: 'OpenAI API authentication failed',
      recovery: 'Set the OPENAI_API_KEY environment variable with a valid API key',
      retryable: false,
    };
  }

  // Model not found
  if (combined.includes('model_not_found') || combined.includes('model not found') || combined.includes('does not exist') || combined.includes('404')) {
    return {
      category: ErrorCategory.MODEL_NOT_FOUND,
      message: 'Requested model not available',
      recovery: 'Will retry with fallback model',
      retryable: true,
    };
  }

  // Rate limited
  if (combined.includes('rate limit') || combined.includes('429') || combined.includes('too many requests')) {
    return {
      category: ErrorCategory.RATE_LIMITED,
      message: 'OpenAI API rate limit reached',
      recovery: 'Retrying with exponential backoff',
      retryable: true,
    };
  }

  // Timeout (handled by caller, but classify if present)
  if (combined.includes('timeout') || combined.includes('etimedout') || combined.includes('timed out')) {
    return {
      category: ErrorCategory.TIMEOUT,
      message: 'Codex CLI execution timed out',
      recovery: 'Increase timeout via CLAUDE_CODEX_TIMEOUT or simplify the prompt',
      retryable: false,
    };
  }

  // Spawn error
  if (combined.includes('spawn') || combined.includes('eacces') || combined.includes('permission denied')) {
    return {
      category: ErrorCategory.SPAWN_ERROR,
      message: `Failed to spawn Codex CLI: ${msg}`,
      recovery: 'Check that Codex CLI is executable and PATH is correct',
      retryable: false,
    };
  }

  // Generic fallback
  return {
    category: ErrorCategory.SPAWN_ERROR,
    message: `Codex CLI error (exit ${exitCode}): ${stderr.trim() || msg}`,
    recovery: 'Check Codex CLI installation and try again',
    retryable: false,
  };
}

/** Format a CodexError for tool response */
export function formatError(err: CodexError): string {
  return `[Codex Error: ${err.category}]\n\n${err.message}\n\nRecovery: ${err.recovery}`;
}

/** Sleep with jitter for exponential backoff */
export function backoffDelay(attempt: number): number {
  const base = Math.min(1000 * Math.pow(2, attempt), 30000);
  const jitter = Math.random() * base * 0.3;
  return base + jitter;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
