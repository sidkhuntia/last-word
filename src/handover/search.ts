import { searchHandoverPages, type SearchHit } from '../clients/confluence';
import { excerpt } from '../shared/text';

const MAX_RESULTS = 5;

// What a successor asks: "how does the billing export work?" Searches only published handover pages, as the
// person asking, so they never see a handover they couldn't open themselves.
export async function findHandoverNotes(query: string): Promise<SearchHit[]> {
  const hits = await searchHandoverPages(query.slice(0, 200), MAX_RESULTS);
  return hits.map((hit) => ({ ...hit, excerpt: excerpt(hit.excerpt, 400) }));
}
