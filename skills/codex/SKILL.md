---
name: codex
description: Send a prompt to OpenAI Codex CLI for a second opinion
user_invocable: true
args: prompt
---

# /codex

Send a prompt to OpenAI Codex CLI for code review, architecture analysis, or a second opinion.

## Behavior

When the user runs `/codex <prompt>`:

1. Take the user's prompt argument (everything after `/codex`)
2. Call the `ask_codex` MCP tool with:
   - `prompt`: The user's prompt
   - `role`: Auto-detect from prompt content:
     - Contains "review" or "bug" -> `reviewer`
     - Contains "architect" or "design" or "structure" -> `architect`
     - Contains "analyze" or "trade-off" or "compare" -> `analyst`
     - Otherwise -> `general`
   - `context_files`: If the conversation has recently discussed specific files, include them
3. Return the Codex response directly to the user

## Examples

- `/codex review this authentication module for security issues`
- `/codex what are the trade-offs between REST and GraphQL for this API?`
- `/codex suggest a better architecture for the data pipeline`
