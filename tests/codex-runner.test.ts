import { describe, it, expect } from 'vitest';
import { validatePrompt, validateModelName } from '../src/security.js';

// codex-runner integration tests would require a real CLI installation.
// Here we test the input validation that codex-runner depends on.

describe('codex-runner input validation', () => {
  describe('validatePrompt', () => {
    it('accepts valid prompt', () => {
      expect(validatePrompt('Review this code')).toBe('Review this code');
    });

    it('trims whitespace', () => {
      expect(validatePrompt('  hello  ')).toBe('hello');
    });

    it('rejects empty string', () => {
      expect(() => validatePrompt('')).toThrow('required');
    });

    it('rejects non-string', () => {
      expect(() => validatePrompt(null as unknown as string)).toThrow('required');
    });

    it('rejects oversized prompt', () => {
      const big = 'x'.repeat(257 * 1024);
      expect(() => validatePrompt(big)).toThrow('limit');
    });
  });

  describe('validateModelName', () => {
    it('accepts valid model names', () => {
      expect(validateModelName('gpt-5.3-codex')).toBe(true);
      expect(validateModelName('o4-mini')).toBe(true);
      expect(validateModelName('gpt-4.1')).toBe(true);
      expect(validateModelName('codex-mini')).toBe(true);
    });

    it('rejects invalid model names', () => {
      expect(validateModelName('')).toBe(false);
      expect(validateModelName('-starts-with-dash')).toBe(false);
      expect(validateModelName('has spaces')).toBe(false);
      expect(validateModelName('UPPERCASE')).toBe(false);
      expect(validateModelName('a'.repeat(65))).toBe(false);
      expect(validateModelName('../path/traversal')).toBe(false);
    });
  });
});
