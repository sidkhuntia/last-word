import { escapeHtml } from '../shared/text';
import type { Handover, KnowledgeItem, Question } from '../shared/types';
import { coveredItemIds } from './progress';

const paragraphs = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((part) => `<p>${escapeHtml(part.trim()).replace(/\n/g, '<br />')}</p>`)
    .join('');

const userLink = (accountId: string) => `<ac:link><ri:user ri:account-id="${escapeHtml(accountId)}" /></ac:link>`;

function itemHeading(item: KnowledgeItem): string {
  const title = escapeHtml(item.title);
  const linked = item.url ? `<a href="${escapeHtml(item.url)}">${title}</a>` : title;
  return `<h3>${linked}</h3>`;
}

function itemBody(item: KnowledgeItem, questions: Question[]): string {
  const facts = [escapeHtml(item.why), item.status ? `Status: ${escapeHtml(item.status)}` : '', item.onlyYou ? '<strong>Nobody else has worked on this.</strong>' : '']
    .filter(Boolean)
    .join(' · ');
  const answered = questions.filter((q) => q.answer);
  const qa = answered.map((q) => `<p><strong>${escapeHtml(q.text)}</strong></p>${paragraphs(q.answer!)}`).join('');
  const open = questions.filter((q) => !q.answer).map((q) => `<li>${escapeHtml(q.text)}</li>`).join('');
  const openBlock = open ? `<p><em>Not answered yet:</em></p><ul>${open}</ul>` : '';
  return `${itemHeading(item)}<p>${facts}</p>${qa}${openBlock}`;
}

// The handover page in Confluence storage format. Items with answers come first, then the remaining only-you
// items as a checklist, then everything else as a short list, so the successor reads the useful part first.
export function renderHandoverPage(handover: Handover, leaverName: string, now = new Date()): string {
  const covered = coveredItemIds(handover);
  const questionsByItem = new Map<string, Question[]>();
  for (const q of handover.questions) questionsByItem.set(q.itemId, [...(questionsByItem.get(q.itemId) ?? []), q]);

  const withAnswers = handover.items.filter((item) => (questionsByItem.get(item.id) ?? []).some((q) => q.answer));
  const answeredIds = new Set(withAnswers.map((item) => item.id));
  const uncoveredOnlyYou = handover.items.filter((item) => item.onlyYou && !answeredIds.has(item.id));
  const rest = handover.items.filter((item) => !item.onlyYou && !answeredIds.has(item.id));

  const successor = handover.successor ? `<p>Picking this up: ${userLink(handover.successor.accountId)}</p>` : '';
  const counts = `${handover.items.length} items mapped, ${handover.items.filter((i) => i.onlyYou).length} that only ${escapeHtml(leaverName)} worked on, ${covered.size} covered by answers below.`;
  const intro = `<p>Handover from ${userLink(handover.accountId)}, written with Last Word on ${now.toISOString().slice(0, 10)}. ${counts}</p>${successor}`;
  const answered = withAnswers.length ? `<h2>What ${escapeHtml(leaverName)} told us</h2>${withAnswers.map((item) => itemBody(item, questionsByItem.get(item.id) ?? [])).join('')}` : '';
  const risky = uncoveredOnlyYou.length
    ? `<h2>Still only in ${escapeHtml(leaverName)}'s head</h2><ul>${uncoveredOnlyYou.map((item) => `<li>${item.url ? `<a href="${escapeHtml(item.url)}">${escapeHtml(item.title)}</a>` : escapeHtml(item.title)} (${escapeHtml(item.why)})</li>`).join('')}</ul>`
    : '';
  const others = rest.length
    ? `<h2>Other work with more than one person on it</h2><ul>${rest.map((item) => `<li>${item.url ? `<a href="${escapeHtml(item.url)}">${escapeHtml(item.title)}</a>` : escapeHtml(item.title)}</li>`).join('')}</ul>`
    : '';
  return `${intro}${answered}${risky}${others}`;
}

export function renderSourceNote(handoverUrl: string, leaverName: string, answerCount: number): string {
  const what = answerCount === 1 ? 'an answer' : `${answerCount} answers`;
  return `<p>${escapeHtml(leaverName)} left ${what} about this in their handover: <a href="${escapeHtml(handoverUrl)}">read the handover</a>.</p>`;
}

// Jira comments take Atlassian Document Format.
export function sourceNoteAdf(handoverUrl: string, leaverName: string, answerCount: number): unknown {
  const what = answerCount === 1 ? 'an answer' : `${answerCount} answers`;
  return {
    type: 'doc',
    version: 1,
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: `${leaverName} left ${what} about this in their handover: ` },
          { type: 'text', text: 'read the handover', marks: [{ type: 'link', attrs: { href: handoverUrl } }] },
          { type: 'text', text: '.' },
        ],
      },
    ],
  };
}
