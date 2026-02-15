import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { getDefaultModel, getNextFallback, getModelLabel, getFallbackChain } from '../src/model-selection.js';

describe('getDefaultModel', () => {
  const originalEnv = process.env.CLAUDE_CODEX_MODEL;

  afterEach(() => {
    if (originalEnv !== undefined) {
      process.env.CLAUDE_CODEX_MODEL = originalEnv;
    } else {
      delete process.env.CLAUDE_CODEX_MODEL;
    }
  });

  it('returns env var when set', () => {
    process.env.CLAUDE_CODEX_MODEL = 'custom-model';
    expect(getDefaultModel()).toBe('custom-model');
  });

  it('returns first fallback chain entry when env not set', () => {
    delete process.env.CLAUDE_CODEX_MODEL;
    expect(getDefaultModel()).toBe('gpt-5.3-codex');
  });

  it('ignores empty env var', () => {
    process.env.CLAUDE_CODEX_MODEL = '  ';
    // trimmed to empty, falsy -> falls back
    expect(getDefaultModel()).toBe('gpt-5.3-codex');
  });
});

describe('getNextFallback', () => {
  it('returns next model in chain', () => {
    expect(getNextFallback('gpt-5.3-codex')).toBe('codex-mini');
    expect(getNextFallback('codex-mini')).toBe('o4-mini');
    expect(getNextFallback('o4-mini')).toBe('gpt-4.1');
  });

  it('returns null at end of chain', () => {
    expect(getNextFallback('gpt-4.1')).toBeNull();
  });

  it('returns null for unknown model', () => {
    expect(getNextFallback('unknown-model')).toBeNull();
  });
});

describe('getModelLabel', () => {
  it('returns label for known models', () => {
    expect(getModelLabel('gpt-5.3-codex')).toBe('GPT-5.3 Codex');
    expect(getModelLabel('o4-mini')).toBe('o4-mini');
  });

  it('returns model id for unknown models', () => {
    expect(getModelLabel('custom-model')).toBe('custom-model');
  });
});

describe('getFallbackChain', () => {
  it('returns 4 models', () => {
    expect(getFallbackChain()).toHaveLength(4);
  });

  it('returns a copy (not mutable)', () => {
    const chain = getFallbackChain();
    chain.pop();
    expect(getFallbackChain()).toHaveLength(4);
  });
});
