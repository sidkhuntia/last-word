import { DynamicTable, Link, Lozenge, Text } from '@forge/react';
import type { KnowledgeItem } from '../../shared/types';

const KIND_LABEL: Record<KnowledgeItem['kind'], string> = {
  page: 'Page',
  blogpost: 'Blog post',
  'work-item': 'Work item',
  goal: 'Goal',
  project: 'Project',
};

const head = {
  cells: [
    { key: 'item', content: 'Item' },
    { key: 'kind', content: 'Type' },
    { key: 'who', content: 'Who else knows it' },
    { key: 'state', content: '' },
  ],
};

function whoElse(item: KnowledgeItem): string {
  if (item.onlyYou) return 'Nobody';
  if (item.others.length === 0) return 'Not checked';
  const names = item.others.map((p) => p.name ?? 'a teammate');
  return names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(', ');
}

// Plain elements only in cells: components with hooks inside DynamicTable cells break UI Kit rendering.
export const ItemList = ({ items, covered }: { items: KnowledgeItem[]; covered: Set<string> }) => (
  <DynamicTable
    head={head}
    rowsPerPage={10}
    rows={items.map((item) => ({
      key: item.id,
      cells: [
        { key: 'item', content: item.url ? <Link href={item.url} openNewTab>{item.title}</Link> : <Text>{item.title}</Text> },
        { key: 'kind', content: KIND_LABEL[item.kind] },
        { key: 'who', content: whoElse(item) },
        {
          key: 'state',
          content: covered.has(item.id) ? (
            <Lozenge appearance="success">Covered</Lozenge>
          ) : item.onlyYou ? (
            <Lozenge appearance="removed">Only you</Lozenge>
          ) : (
            <Lozenge>Shared</Lozenge>
          ),
        },
      ],
    }))}
  />
);
