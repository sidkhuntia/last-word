import { vi } from 'vitest';

// In-memory stand-in for @forge/kvs. Values are copied on write, like the real store.
export const store = new Map<string, unknown>();

export const kvsModule = {
  kvs: {
    get: vi.fn(async (key: string) => store.get(key)),
    set: vi.fn(async (key: string, value: unknown) => {
      store.set(key, JSON.parse(JSON.stringify(value)));
    }),
    delete: vi.fn(async (key: string) => {
      store.delete(key);
    }),
  },
};
