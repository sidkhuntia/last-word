import { describe, expect, it } from 'vitest';
import { applyAnswers } from '../../src/handover/progress';
import { renderHandoverPage, sourceNoteAdf } from '../../src/handover/render';
import { handover } from '../fakes/handover';

describe('renderHandoverPage', () => {
  const h = applyAnswers(
    handover({ successor: { accountId: 'ana' } }),
    [
      { questionId: 'p1#q1', answer: 'Finance closes <at> 1am.\n\nThen the bank file lands.' },
      { questionId: 'p1#q2', answer: 'Call Ravi.' },
    ],
    'app',
    new Date('2026-12-15T00:00:00Z'),
  ).handover;
  const html = renderHandoverPage(h, 'Priya', new Date('2026-12-15T00:00:00Z'));

  it('escapes answers and keeps paragraphs', () => {
    expect(html).toContain('Finance closes &lt;at&gt; 1am.</p><p>Then the bank file lands.');
  });

  it('puts answered items first and lists what is still only in their head', () => {
    expect(html.indexOf('What Priya told us')).toBeLessThan(html.indexOf("Still only in Priya's head"));
    expect(html).toContain('PAY-7 Retry failed payouts');
    expect(html).toContain('ri:account-id="ana"');
    expect(html).toContain('2026-12-15');
  });
});

describe('sourceNoteAdf', () => {
  it('links the handover page', () => {
    expect(JSON.stringify(sourceNoteAdf('https://x/handover', 'Priya', 2))).toContain('"href":"https://x/handover"');
  });
});
