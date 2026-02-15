import type { SessionState, CodexError } from './types.js';

const state: SessionState = {
  callCount: 0,
  lastModel: null,
  lastError: null,
  cliPath: null,
  cliVersion: null,
};

export function getSession(): Readonly<SessionState> {
  return { ...state };
}

export function recordCall(model: string): void {
  state.callCount++;
  state.lastModel = model;
  state.lastError = null;
}

export function recordError(error: CodexError): void {
  state.lastError = error;
}

export function setCliInfo(path: string, version: string): void {
  state.cliPath = path;
  state.cliVersion = version;
}

export function resetSession(): void {
  state.callCount = 0;
  state.lastModel = null;
  state.lastError = null;
  state.cliPath = null;
  state.cliVersion = null;
}
