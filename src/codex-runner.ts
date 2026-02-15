import { spawn } from 'node:child_process';
import { detectCli } from './cli-detection.js';
import { validatePrompt, validateModelName, readFileSecure, wrapFileContent, validateTotalContextSize } from './security.js';
import { parseCodexOutput } from './output-parser.js';
import { classifyError, formatError, backoffDelay, sleep } from './error-handling.js';
import { getDefaultModel, getNextFallback } from './model-selection.js';
import { recordCall, recordError, setCliInfo } from './session-context.js';
import { ErrorCategory, type AskCodexInput, type CodexResponse, type CodexError } from './types.js';

const ROLE_SYSTEM_PROMPTS: Record<string, string> = {
  reviewer: 'You are an expert code reviewer. Analyze code for bugs, security issues, performance problems, and style. Be specific and actionable.',
  architect: 'You are a senior software architect. Evaluate architecture, suggest patterns, identify technical debt, and propose improvements.',
  analyst: 'You are an analytical thinker. Break down problems systematically, consider trade-offs, and provide well-reasoned recommendations.',
  general: 'You are a helpful coding assistant. Provide clear, concise, and accurate responses.',
};

function getTimeout(): number {
  const env = process.env.CLAUDE_CODEX_TIMEOUT;
  if (env) {
    const val = parseInt(env, 10);
    if (!isNaN(val) && val > 0) return val;
  }
  return 120_000;
}

function getMaxRetries(): number {
  const env = process.env.CLAUDE_CODEX_MAX_RETRIES;
  if (env) {
    const val = parseInt(env, 10);
    if (!isNaN(val) && val >= 0) return val;
  }
  return 3;
}

export async function runCodex(input: AskCodexInput): Promise<CodexResponse> {
  // Validate inputs
  const prompt = validatePrompt(input.prompt);
  const role = input.role ?? 'general';
  let model = input.model ?? getDefaultModel();

  if (input.model && !validateModelName(input.model)) {
    throw new Error(`Invalid model name: ${input.model}`);
  }

  // Detect CLI
  const cli = await detectCli();
  if (!cli) {
    const err: CodexError = {
      category: ErrorCategory.CLI_NOT_FOUND,
      message: 'Codex CLI not found on PATH',
      recovery: 'Install Codex CLI: npm install -g @openai/codex',
      retryable: false,
    };
    recordError(err);
    throw new Error(formatError(err));
  }
  setCliInfo(cli.path, cli.version);

  // Build context from files
  const contextParts: string[] = [];
  if (input.context_files?.length) {
    const workDir = process.cwd();
    for (const filePath of input.context_files) {
      try {
        const content = await readFileSecure(filePath, workDir);
        contextParts.push(wrapFileContent(filePath, content));
      } catch (e) {
        contextParts.push(`--- FILE: ${filePath} ---\n[Error reading file: ${e instanceof Error ? e.message : String(e)}]\n--- END FILE ---`);
      }
    }
    validateTotalContextSize(contextParts);
  }

  // Build full prompt
  const systemPrompt = ROLE_SYSTEM_PROMPTS[role] ?? ROLE_SYSTEM_PROMPTS.general;
  const fullPrompt = [
    systemPrompt,
    ...contextParts,
    prompt,
  ].join('\n\n');

  // Execute with retries and fallback
  const maxRetries = getMaxRetries();
  const timeout = getTimeout();
  let lastError: CodexError | null = null;
  let retries = 0;

  while (retries <= maxRetries) {
    try {
      const start = Date.now();
      const text = await spawnCodex(cli.path, model, fullPrompt, timeout);
      const duration = Date.now() - start;

      recordCall(model);
      return {
        text,
        model,
        role,
        durationMs: duration,
        retries,
      };
    } catch (e) {
      const stderr = e instanceof SpawnResult ? e.stderr : '';
      const exitCode = e instanceof SpawnResult ? e.exitCode : null;
      lastError = classifyError(e, stderr, exitCode);

      // Model not found -> try fallback
      if (lastError.category === ErrorCategory.MODEL_NOT_FOUND) {
        const next = getNextFallback(model);
        if (next) {
          model = next;
          continue; // Don't count as a retry
        }
      }

      // Rate limited -> backoff and retry
      if (lastError.category === ErrorCategory.RATE_LIMITED && retries < maxRetries) {
        const delay = backoffDelay(retries);
        await sleep(delay);
        retries++;
        continue;
      }

      // Non-retryable -> fail immediately
      if (!lastError.retryable) break;

      retries++;
    }
  }

  recordError(lastError!);
  throw new Error(formatError(lastError!));
}

class SpawnResult extends Error {
  constructor(
    message: string,
    public readonly stderr: string,
    public readonly exitCode: number | null,
  ) {
    super(message);
    this.name = 'SpawnResult';
  }
}

function spawnCodex(
  cliPath: string,
  model: string,
  prompt: string,
  timeout: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const isWindows = process.platform === 'win32';
    const args = ['exec', '-m', model, '--json', '--full-auto'];

    const proc = spawn(cliPath, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: isWindows,
      timeout,
      env: { ...process.env },
    });

    let stdout = '';
    let stderr = '';
    let killed = false;

    const timer = setTimeout(() => {
      killed = true;
      proc.kill('SIGTERM');
    }, timeout);

    proc.stdout?.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
      // Cap stdout at 10MB
      if (Buffer.byteLength(stdout, 'utf8') > 10 * 1024 * 1024) {
        killed = true;
        proc.kill('SIGTERM');
      }
    });

    proc.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    proc.on('close', (code) => {
      clearTimeout(timer);

      if (killed && stdout.length > 0) {
        // Return partial output on timeout
        resolve(parseCodexOutput(stdout));
        return;
      }

      if (code !== 0) {
        reject(new SpawnResult(
          `Codex exited with code ${code}`,
          stderr,
          code,
        ));
        return;
      }

      resolve(parseCodexOutput(stdout));
    });

    proc.on('error', (err) => {
      clearTimeout(timer);
      reject(new SpawnResult(err.message, stderr, null));
    });

    // Write prompt to stdin and close
    proc.stdin?.write(prompt);
    proc.stdin?.end();
  });
}
