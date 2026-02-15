import { describe, it, expect } from 'vitest';
import { classifyError, formatError, backoffDelay } from '../src/error-handling.js';
import { ErrorCategory } from '../src/types.js';

describe('classifyError', () => {
  it('detects CLI not found (ENOENT)', () => {
    const err = classifyError(new Error('spawn codex ENOENT'), '', null);
    expect(err.category).toBe(ErrorCategory.CLI_NOT_FOUND);
    expect(err.retryable).toBe(false);
    expect(err.recovery).toContain('npm install');
  });

  it('detects auth failure', () => {
    const err = classifyError(new Error('exit 1'), 'Invalid API key', 1);
    expect(err.category).toBe(ErrorCategory.AUTH_FAILED);
    expect(err.retryable).toBe(false);
    expect(err.recovery).toContain('OPENAI_API_KEY');
  });

  it('detects model not found (404)', () => {
    const err = classifyError(new Error('exit 1'), 'Error 404: model_not_found', 1);
    expect(err.category).toBe(ErrorCategory.MODEL_NOT_FOUND);
    expect(err.retryable).toBe(true);
  });

  it('detects rate limiting', () => {
    const err = classifyError(new Error('exit 1'), '429 Too Many Requests', 1);
    expect(err.category).toBe(ErrorCategory.RATE_LIMITED);
    expect(err.retryable).toBe(true);
  });

  it('detects timeout', () => {
    const err = classifyError(new Error('ETIMEDOUT'), '', null);
    expect(err.category).toBe(ErrorCategory.TIMEOUT);
    expect(err.retryable).toBe(false);
  });

  it('detects spawn/permission errors', () => {
    const err = classifyError(new Error('spawn EACCES'), '', null);
    expect(err.category).toBe(ErrorCategory.SPAWN_ERROR);
    expect(err.retryable).toBe(false);
  });

  it('falls back to SPAWN_ERROR for unknown errors', () => {
    const err = classifyError(new Error('something weird'), 'unknown error', 42);
    expect(err.category).toBe(ErrorCategory.SPAWN_ERROR);
    expect(err.retryable).toBe(false);
  });
});

describe('formatError', () => {
  it('formats error with category and recovery', () => {
    const formatted = formatError({
      category: ErrorCategory.CLI_NOT_FOUND,
      message: 'CLI not found',
      recovery: 'Install it',
      retryable: false,
    });

    expect(formatted).toContain('CLI_NOT_FOUND');
    expect(formatted).toContain('CLI not found');
    expect(formatted).toContain('Install it');
  });
});

describe('backoffDelay', () => {
  it('increases with attempt number', () => {
    const d0 = backoffDelay(0);
    const d1 = backoffDelay(1);
    const d2 = backoffDelay(2);

    // Base doubles each time (1000, 2000, 4000) + jitter
    expect(d0).toBeGreaterThanOrEqual(1000);
    expect(d0).toBeLessThan(1500);
    expect(d1).toBeGreaterThanOrEqual(2000);
    expect(d2).toBeGreaterThanOrEqual(4000);
  });

  it('caps at 30 seconds', () => {
    const d10 = backoffDelay(10);
    expect(d10).toBeLessThanOrEqual(39000); // 30000 + 30% jitter
  });
});
