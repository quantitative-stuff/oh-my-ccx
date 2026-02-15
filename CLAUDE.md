# claude-codex

Standalone Claude Code plugin for OpenAI Codex CLI.

## Tools

### `ask_codex` - Send a prompt to Codex CLI
Use this tool when you need a second opinion, code review, or architectural analysis from OpenAI's Codex model.

**When to use:**
- Code review: `ask_codex(prompt: "Review this code for bugs", context_files: ["src/main.ts"], role: "reviewer")`
- Architecture: `ask_codex(prompt: "Evaluate this API design", context_files: ["src/api/"], role: "architect")`
- Analysis: `ask_codex(prompt: "What are the trade-offs?", role: "analyst")`
- General: `ask_codex(prompt: "Explain this algorithm", context_files: ["algo.py"])`

**When NOT to use:**
- Simple questions you can answer directly
- File operations (use Read/Write/Edit instead)
- Git operations (use Bash instead)

### `codex_status` - Check Codex CLI health
Use to diagnose issues: CLI installation, API key, model availability.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENAI_API_KEY` | (required) | OpenAI API key |
| `CLAUDE_CODEX_MODEL` | `gpt-5.3-codex` | Default model |
| `CLAUDE_CODEX_TIMEOUT` | `120000` | Timeout in ms |
| `CLAUDE_CODEX_MAX_RETRIES` | `3` | Rate-limit retries |
