export class LastWordError extends Error {
  readonly code: string;
  readonly userMessage: string;

  constructor(code: string, userMessage: string) {
    super(userMessage);
    this.name = 'LastWordError';
    this.code = code;
    this.userMessage = userMessage;
  }
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const GENERIC_MESSAGE = 'Something went wrong in Last Word. Check forge logs for details, then try again.';

export function toUserMessage(err: unknown): string {
  return err instanceof LastWordError ? err.userMessage : GENERIC_MESSAGE;
}

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function fail(err: unknown): Result<never> {
  return { ok: false, error: toUserMessage(err) };
}

const STATUS_HINTS: Record<number, string> = {
  401: 'rejected the request. Check the app has the scopes in manifest.yml, then run forge deploy and forge install --upgrade.',
  403: "denied access. You may not have permission to see or change this item.",
  404: 'could not find that item, or you cannot see it.',
  429: 'is rate limiting requests. Wait a minute and try again.',
};

export function httpError(product: string, status: number, extra?: string): LastWordError {
  const hint = STATUS_HINTS[status] ?? 'returned an unexpected error. Try again, and check forge logs if it persists.';
  return new LastWordError(`http_${status}`, [`${product} (${status}) ${hint}`, extra].filter(Boolean).join(' '));
}
