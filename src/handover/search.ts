import { getPage, searchHandoverPages, type SearchHit } from '../clients/confluence';
import { log } from '../shared/log';
import { excerpt } from '../shared/text';
import { parseHandoverSections, parseHandoverTitle, type HandoverAnswer, type HandoverSection } from './parse';

const MAX_RESULTS = 5;
// Only the best few pages are opened, each costs a Confluence call.
const PAGES_TO_READ = 3;
const MAX_SECTIONS = 3;
const MAX_ANSWER_CHARS = 1500;
const EXCERPT_CHARS = 400;
const MIN_TERM_CHARS = 3;

// Words that would match almost every handover page.
const COMMON_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'what', 'who', 'how', 'why', 'when', 'where', 'which', 'did', 'does',
  'was', 'were', 'are', 'you', 'your', 'about', 'say', 'said', 'tell', 'told', 'any', 'from', 'have', 'has', 'handover',
  'notes', 'note', 'left', 'know', 'there', 'their', 'them', 'they', 'can', 'could', 'should', 'would', 'please',
]);

// A search hit plus what the handover actually says. `sections` is empty when the page couldn't be read, and the
// excerpt is then all there is.
export interface HandoverNote extends SearchHit {
  leaver?: string;
  date?: string;
  sections: HandoverSection[];
}

// Lower-case words, with a trailing "s" dropped so "exports" finds "export".
function words(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).map((word) => (word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word));
}

function queryTerms(query: string): Set<string> {
  return new Set(words(query).filter((word) => word.length >= MIN_TERM_CHARS && !COMMON_WORDS.has(word)));
}

function overlap(section: HandoverSection, terms: Set<string>): number {
  const text = [section.itemTitle, ...section.answers.flatMap((a) => [a.question, a.answer])].join(' ');
  const present = new Set(words(text));
  let count = 0;
  for (const term of terms) if (present.has(term)) count += 1;
  return count;
}

// The sections that mention the query, best first. With no match, or nothing to match on, the first few answered
// sections, so the successor still gets something from the right handover.
export function pickSections(sections: HandoverSection[], query: string): HandoverSection[] {
  const terms = queryTerms(query);
  const scored = sections.map((section, index) => ({ section, index, score: terms.size ? overlap(section, terms) : 0 }));
  const matching = scored.filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score || a.index - b.index);
  const chosen = matching.length > 0 ? matching : scored;
  return chosen.slice(0, MAX_SECTIONS).map((entry) => entry.section);
}

const capAnswer = (entry: HandoverAnswer): HandoverAnswer => ({ ...entry, answer: excerpt(entry.answer, MAX_ANSWER_CHARS) });

async function readNote(hit: SearchHit, query: string): Promise<HandoverNote> {
  const base: HandoverNote = { ...hit, excerpt: excerpt(hit.excerpt, EXCERPT_CHARS), sections: [] };
  try {
    const page = await getPage(hit.pageId);
    const sections = pickSections(parseHandoverSections(page.storage), query).map((section) => ({ ...section, answers: section.answers.map(capAnswer) }));
    return { ...base, ...parseHandoverTitle(page.title || hit.title), sections };
  } catch {
    // Never lose the hit: the excerpt still tells the successor which handover to open.
    log('handover_page_unreadable', {});
    return { ...base, ...parseHandoverTitle(hit.title) };
  }
}

// What a successor asks: "what did Priya say about the billing export?" Searches only published handover pages, as
// the person asking, so they never see a handover they couldn't open themselves. The top hits are opened so the
// answer comes back, not just the page intro that CQL returns as an excerpt.
export async function findHandoverNotes(query: string): Promise<HandoverNote[]> {
  const hits = await searchHandoverPages(query.slice(0, 200), MAX_RESULTS);
  return Promise.all(
    hits.map((hit, index) =>
      index < PAGES_TO_READ ? readNote(hit, query) : Promise.resolve<HandoverNote>({ ...hit, excerpt: excerpt(hit.excerpt, EXCERPT_CHARS), ...parseHandoverTitle(hit.title), sections: [] }),
    ),
  );
}
