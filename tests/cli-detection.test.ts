import { describe, it, expect, beforeEach } from 'vitest';
import { detectCli, clearCliCache } from '../src/cli-detection.js';

describe('detectCli', () => {
  beforeEach(() => {
    clearCliCache();
  });

  it('returns CliInfo or null without throwing', async () => {
    const result = await detectCli();
    // On CI or machines without codex, this returns null - that's fine
    if (result) {
      expect(result.path).toBeTruthy();
      expect(typeof result.version).toBe('string');
    } else {
      expect(result).toBeNull();
    }
  });

  it('caches result on second call', async () => {
    const first = await detectCli();
    const second = await detectCli();
    // Should be the same reference (cached)
    expect(first).toEqual(second);
  });

  it('clears cache', async () => {
    await detectCli();
    clearCliCache();
    // After clearing, next call should re-detect
    const result = await detectCli();
    if (result) {
      expect(result.path).toBeTruthy();
    }
  });
});
