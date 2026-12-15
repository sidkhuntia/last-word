import { storageToText } from '../shared/text';

export interface HandoverAnswer {
  question: string;
  answer: string;
}

// One item of the handover page, with the questions that have answers.
export interface HandoverSection {
  itemTitle: string;
  itemUrl?: string;
  answers: HandoverAnswer[];
}

const TITLE_PATTERN = /^Handover:\s*(.+?)\s*\((\d{4}-\d{2}-\d{2})\)(?:\s*\(\d+\))?\s*$/;

// Page titles are "Handover: <name> (<date>)", with " (2)" or " (3)" when that title was taken, see publish.ts.
export function parseHandoverTitle(title: string): { leaver?: string; date?: string } {
  const match = TITLE_PATTERN.exec(title.trim());
  return match ? { leaver: match[1], date: match[2] } : {};
}

function hrefOf(heading: string): string | undefined {
  const href = /<a\s[^>]*href="([^"]*)"/i.exec(heading)?.[1];
  // storageToText decodes entities, so run the href through it too ("&amp;" in a query string).
  return href ? storageToText(href) || undefined : undefined;
}

function parseItem(chunk: string): HandoverSection | null {
  const headingEnd = chunk.search(/<\/h3>/i);
  if (headingEnd < 0) return null;
  const heading = chunk.slice(0, headingEnd).replace(/^<h3[^>]*>/i, '');
  // The answers end where the checklist heading or the "Not answered yet" list begins.
  const afterHeading = chunk.slice(headingEnd + '</h3>'.length);
  const body = afterHeading.split(/<h2[\s>]/i)[0].split(/<p><em>Not answered yet/i)[0];
  // The first paragraph is always the facts line (why it is theirs, status). Drop it so a facts line that is
  // only bold text is never read as a question.
  const rest = body.replace(/^\s*<p>[\s\S]*?<\/p>/i, '');
  // split() with a capture group gives [before, question, answer, question, answer, ...].
  const parts = rest.split(/<p><strong>([\s\S]*?)<\/strong><\/p>/i);
  const answers: HandoverAnswer[] = [];
  for (let i = 1; i + 1 < parts.length; i += 2) {
    const question = storageToText(parts[i]);
    const answer = storageToText(parts[i + 1]);
    if (question && answer) answers.push({ question, answer });
  }
  const itemTitle = storageToText(heading);
  if (!itemTitle || answers.length === 0) return null;
  return { itemTitle, itemUrl: hrefOf(heading), answers };
}

// Reads the page written by renderHandoverPage back into sections. Only items with at least one answer are
// returned. A page that doesn't match the format simply yields no sections.
export function parseHandoverSections(storage: string): HandoverSection[] {
  return storage
    .split(/(?=<h3[\s>])/i)
    .slice(1)
    .flatMap((chunk) => {
      const section = parseItem(chunk);
      return section ? [section] : [];
    });
}
