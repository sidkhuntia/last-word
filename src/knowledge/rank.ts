import type { KnowledgeItem } from '../shared/types';

export const MAX_ITEMS = 40;

const KIND_WEIGHT: Record<KnowledgeItem['kind'], number> = {
  goal: 30,
  project: 25,
  'work-item': 20,
  page: 15,
  blogpost: 5,
};

const DAY_MS = 86_400_000;

// Something only you have touched outranks everything else. Within each group, goals and open work beat pages,
// and recent activity beats old activity, because a stale page is less likely to be needed next week.
export function scoreItem(item: Omit<KnowledgeItem, 'score'>, now: Date): number {
  let score = item.onlyYou ? 100 : 0;
  score += KIND_WEIGHT[item.kind];
  if (item.updatedAt) {
    const ageDays = (now.getTime() - Date.parse(item.updatedAt)) / DAY_MS;
    // Clamped both ways: a date in the future gives a negative age and must not beat the +20 maximum.
    if (Number.isFinite(ageDays)) score += Math.min(20, Math.max(0, 20 - Math.floor(ageDays / 9)));
  }
  return score;
}

export function rankItems(items: Omit<KnowledgeItem, 'score'>[], now: Date): KnowledgeItem[] {
  return items
    .map((item) => ({ ...item, score: scoreItem(item, now) }))
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, MAX_ITEMS);
}
