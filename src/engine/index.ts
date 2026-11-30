export const ENGINE_VERSION = '0.1.0';

export function createGame() {
  return { version: ENGINE_VERSION, status: 'ready' as const };
}

export * from './level';
