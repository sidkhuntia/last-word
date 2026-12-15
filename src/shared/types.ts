// The handover is the one record Last Word keeps per person. It lives in Forge KVS under the leaver's account id
// until they publish it, and only they can read or change it.

export type ItemKind = 'page' | 'blogpost' | 'work-item' | 'goal' | 'project';
export type MapSource = 'graph' | 'rest' | 'mixed';

export interface Person {
  accountId: string;
  name?: string;
}

export interface KnowledgeItem {
  // Stable id: the Teamwork Graph ARI when we have one, otherwise "page:<id>" or "issue:<key>".
  id: string;
  kind: ItemKind;
  title: string;
  url?: string;
  // Page id or issue key, used for REST calls (excerpts, notes, comments).
  ref?: { pageId?: string; issueKey?: string; issueId?: string };
  status?: string;
  updatedAt?: string;
  // People other than the leaver who wrote, edited or commented on the item.
  others: Person[];
  // True when nobody but the leaver has touched the item. These are the red items on the map.
  onlyYou: boolean;
  // Why the item is on the map, in plain words ("You created it", "Assigned to you").
  why: string;
  // Higher is more urgent to hand over. See knowledge/rank.ts.
  score: number;
}

export interface Question {
  id: string;
  itemId: string;
  text: string;
  answer?: string;
  skipped?: boolean;
  answeredAt?: string;
  via?: 'app' | 'rovo';
}

export type HandoverStatus = 'mapped' | 'ready' | 'interviewing' | 'published';

export interface PublishedPage {
  id: string;
  url: string;
  title: string;
  publishedAt: string;
  notesAdded: number;
}

export interface Handover {
  accountId: string;
  createdAt: string;
  updatedAt: string;
  status: HandoverStatus;
  mapSource: MapSource;
  // Lines that say which part of the map could not be read, so a short list never looks complete.
  gaps: string[];
  items: KnowledgeItem[];
  questions: Question[];
  successor?: Person;
  published?: PublishedPage;
}

// What the UI and the Rovo agent see about progress. "Covered" means every question on the item is answered.
export interface HandoverSummary {
  status: HandoverStatus;
  items: number;
  onlyYou: number;
  onlyYouUncovered: number;
  questions: number;
  answered: number;
  skipped: number;
  published?: PublishedPage;
}
