import type { ModelEntry } from './types.js';

/** Ordered fallback chain - first available model wins */
const FALLBACK_CHAIN: ModelEntry[] = [
  { id: 'gpt-5.3-codex', label: 'GPT-5.3 Codex' },
  { id: 'codex-mini', label: 'Codex Mini' },
  { id: 'o4-mini', label: 'o4-mini' },
  { id: 'gpt-4.1', label: 'GPT-4.1' },
];

/** Get the default model from env or fallback chain */
export function getDefaultModel(): string {
  const envModel = process.env.CLAUDE_CODEX_MODEL;
  if (envModel && envModel.trim()) {
    return envModel.trim();
  }
  return FALLBACK_CHAIN[0].id;
}

/** Get the next fallback model after the given model, or null if exhausted */
export function getNextFallback(currentModel: string): string | null {
  const idx = FALLBACK_CHAIN.findIndex((m) => m.id === currentModel);
  if (idx === -1 || idx >= FALLBACK_CHAIN.length - 1) {
    return null;
  }
  return FALLBACK_CHAIN[idx + 1].id;
}

/** Get human-readable label for a model */
export function getModelLabel(modelId: string): string {
  const entry = FALLBACK_CHAIN.find((m) => m.id === modelId);
  return entry?.label ?? modelId;
}

/** Get the full fallback chain (for diagnostics) */
export function getFallbackChain(): ModelEntry[] {
  return [...FALLBACK_CHAIN];
}
