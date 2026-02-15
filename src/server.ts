import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { runCodex } from './codex-runner.js';
import { detectCli } from './cli-detection.js';
import { getDefaultModel, getFallbackChain } from './model-selection.js';
import { getSession } from './session-context.js';
import type { AskCodexInput } from './types.js';

const server = new McpServer({
  name: 'codex',
  version: '1.0.0',
});

// ── Tool 1: ask_codex ──
server.tool(
  'ask_codex',
  'Send a prompt to OpenAI Codex CLI. Use for code review, architecture analysis, or getting a second opinion from a different AI model. Supports roles: reviewer, architect, analyst, general.',
  {
    prompt: z.string().describe('What to ask Codex'),
    context_files: z.array(z.string()).optional().describe('File paths to include as context'),
    model: z.string().optional().describe('Model override (default: auto-detect best available)'),
    role: z.enum(['reviewer', 'architect', 'analyst', 'general']).optional().describe('Role perspective: reviewer, architect, analyst, or general'),
  },
  async (params) => {
    try {
      const input: AskCodexInput = {
        prompt: params.prompt,
        context_files: params.context_files,
        model: params.model,
        role: params.role,
      };

      const response = await runCodex(input);

      const header = `[Codex | ${response.model} | ${response.role}]`;
      const meta = response.retries > 0
        ? `\n(${response.retries} retries, ${(response.durationMs / 1000).toFixed(1)}s)`
        : '';

      return {
        content: [
          {
            type: 'text' as const,
            text: `${header}${meta}\n\n${response.text}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text' as const,
            text: error instanceof Error ? error.message : String(error),
          },
        ],
        isError: true,
      };
    }
  },
);

// ── Tool 2: codex_status ──
server.tool(
  'codex_status',
  'Check Codex CLI status: installation, API key, default model, and session info.',
  {},
  async () => {
    const cli = await detectCli();
    const session = getSession();
    const hasKey = !!process.env.OPENAI_API_KEY;
    const defaultModel = getDefaultModel();
    const chain = getFallbackChain();

    const lines = [
      '## Codex CLI Status',
      '',
      `**CLI installed:** ${cli ? `Yes (${cli.path})` : 'No - install with: npm i -g @openai/codex'}`,
      `**CLI version:** ${cli?.version ?? 'N/A'}`,
      `**API key set:** ${hasKey ? 'Yes' : 'No - set OPENAI_API_KEY env variable'}`,
      `**Default model:** ${defaultModel}`,
      `**Fallback chain:** ${chain.map((m) => m.id).join(' -> ')}`,
      '',
      '### Session',
      `**Calls made:** ${session.callCount}`,
      `**Last model:** ${session.lastModel ?? 'None'}`,
      `**Last error:** ${session.lastError ? `${session.lastError.category}: ${session.lastError.message}` : 'None'}`,
    ];

    return {
      content: [{ type: 'text' as const, text: lines.join('\n') }],
    };
  },
);

// ── Start server ──
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  process.stderr.write(`codex-server fatal: ${err}\n`);
  process.exit(1);
});
