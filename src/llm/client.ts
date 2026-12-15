import { chat } from '@forge/llm';
import type { Message } from '@forge/llm';
import { LastWordError } from '../shared/errors';

export const MODEL = 'claude-haiku-5-5';

export interface Prompt {
  system: string;
  user: string;
}

function contentToText(content: Message['content']): string {
  if (typeof content === 'string') return content;
  return content.map((part) => (part.type === 'text' ? part.text : '')).join('');
}

// 5.x models reject temperature and top_p, so only the token cap is sent.
export async function complete(prompt: Prompt, maxTokens: number): Promise<string> {
  const response = await chat({
    model: MODEL,
    messages: [
      { role: 'system', content: prompt.system },
      { role: 'user', content: prompt.user },
    ],
    max_completion_tokens: maxTokens,
  });
  const message = response.choices[0]?.message;
  const text = message ? contentToText(message.content) : '';
  if (!text.trim()) throw new LastWordError('llm_empty', 'The language model returned an empty answer.');
  return text;
}

export function neutralize(text: string): string {
  return text.replace(/={3,}/g, '==');
}

export function block(name: string, body: string): string {
  return `===== BEGIN ${name} =====\n${neutralize(body)}\n===== END ${name} =====`;
}

export function extractJson(raw: string): unknown {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
