import { describe, it, expect } from 'vitest';
import { parseCodexOutput } from '../src/output-parser.js';

describe('parseCodexOutput', () => {
  it('extracts assistant message content from JSONL', () => {
    const input = [
      '{"type":"message","role":"assistant","content":"Hello world"}',
      '{"type":"message","role":"assistant","content":"Second line"}',
    ].join('\n');

    expect(parseCodexOutput(input)).toBe('Hello world\nSecond line');
  });

  it('ignores non-assistant messages', () => {
    const input = [
      '{"type":"message","role":"system","content":"system prompt"}',
      '{"type":"message","role":"assistant","content":"response"}',
      '{"type":"message","role":"user","content":"question"}',
    ].join('\n');

    expect(parseCodexOutput(input)).toBe('response');
  });

  it('ignores function_call and function_call_output events', () => {
    const input = [
      '{"type":"function_call","name":"read_file","arguments":"{}"}',
      '{"type":"function_call_output","output":"file contents"}',
      '{"type":"message","role":"assistant","content":"analysis"}',
    ].join('\n');

    expect(parseCodexOutput(input)).toBe('analysis');
  });

  it('falls back to raw output if no JSONL parsed', () => {
    const input = 'Just plain text response';
    expect(parseCodexOutput(input)).toBe('Just plain text response');
  });

  it('handles empty input', () => {
    expect(parseCodexOutput('')).toBe('');
  });

  it('handles malformed JSON lines gracefully', () => {
    const input = [
      'not json',
      '{"type":"message","role":"assistant","content":"valid"}',
      '{broken',
    ].join('\n');

    expect(parseCodexOutput(input)).toBe('valid');
  });

  it('handles messages without content field', () => {
    const input = '{"type":"message","role":"assistant"}';
    // No content field, so nothing extracted -> falls back to raw
    expect(parseCodexOutput(input)).toBe(input);
  });

  it('handles mixed valid and invalid lines', () => {
    const input = [
      '',
      '{"type":"message","role":"assistant","content":"first"}',
      '',
      '{"type":"message","role":"assistant","content":"second"}',
    ].join('\n');

    expect(parseCodexOutput(input)).toBe('first\nsecond');
  });
});
