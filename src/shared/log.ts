type Primitive = string | number | boolean;

function isPrimitive(value: unknown): value is Primitive {
  return ['string', 'number', 'boolean'].includes(typeof value);
}

// One JSON line per event. Only primitives are logged, so page text, answers and names never reach the logs
// unless a caller passes them on purpose.
export function log(event: string, fields: Record<string, unknown> = {}): void {
  const safe = Object.fromEntries(Object.entries(fields).filter(([, value]) => isPrimitive(value)));
  console.log(JSON.stringify({ event, ...safe }));
}
