import { useCallback, useEffect, useState } from 'react';
import { invoke } from '@forge/bridge';
import type { Result } from '../../shared/errors';

export const UNREACHABLE = 'Last Word could not reach its backend. Reload the page and try again.';

// Resolvers return Result<T>, but invoke itself can still reject (for example when a resolver is not deployed yet).
export async function call<T>(name: string, payload?: Record<string, unknown>): Promise<Result<T>> {
  try {
    return (await invoke<Result<T>>(name, payload)) as Result<T>;
  } catch {
    return { ok: false, error: UNREACHABLE };
  }
}

export function useResolver<T>(name: string) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });

  const reload = useCallback(async () => {
    setState((previous) => ({ ...previous, loading: true }));
    const result = await call<T>(name);
    setState((previous) => (result.ok ? { data: result.data, loading: false } : { data: previous.data, error: result.error, loading: false }));
  }, [name]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload, setData: (data: T) => setState({ data, loading: false }) };
}

// Runs a mutating resolver on demand and tracks its busy and error state.
export function useAction<T>(name: string, onSuccess?: (data: T) => void) {
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });

  const run = async (payload?: Record<string, unknown>): Promise<T | undefined> => {
    setState({ busy: true });
    const result = await call<T>(name, payload);
    if (!result.ok) {
      setState({ busy: false, error: result.error });
      return undefined;
    }
    onSuccess?.(result.data);
    setState({ busy: false });
    return result.data;
  };

  return { ...state, run };
}
