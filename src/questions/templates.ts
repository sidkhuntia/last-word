import type { ItemKind } from '../shared/types';

// Used when the language model is unavailable or its answer is unusable. Still specific to the item, because
// each one names it.
const TEMPLATES: Record<ItemKind, ((title: string) => string)[]> = {
  page: [
    (t) => `What does someone need to know to keep "${t}" accurate, and what on it is already out of date?`,
    (t) => `Who relies on "${t}", and what would they ask you about it that the page doesn't answer?`,
  ],
  blogpost: [(t) => `Is anything in "${t}" still being acted on, and who should follow up on it?`],
  'work-item': [
    (t) => `Where exactly did you leave ${t}, and what is the very next step?`,
    (t) => `What about ${t} isn't written down anywhere, like a workaround, a contact or a reason for a decision?`,
  ],
  goal: [
    (t) => `How is "${t}" really going, and what would put it at risk after you leave?`,
    (t) => `Who should own "${t}" next, and what do they need from you to pick it up?`,
  ],
  project: [(t) => `What decisions on "${t}" are still open, and who needs to make them?`],
};

export function templateQuestions(kind: ItemKind, title: string, max: number): string[] {
  return TEMPLATES[kind].slice(0, max).map((make) => make(title));
}
