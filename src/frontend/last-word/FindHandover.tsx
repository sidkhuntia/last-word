import { useRef, useState } from 'react';
import { Button, Heading, Inline, Label, Link, SectionMessage, Stack, Text, Textfield } from '@forge/react';
import type { HandoverNote } from '../../handover/search';
import { useAction } from './hooks';

// For whoever takes over. It runs the same search as the Rovo action, so a site without Rovo still gets the answers.
const Note = ({ note }: { note: HandoverNote }) => (
  <Stack space="space.100">
    <Link href={note.url} openNewTab>
      {note.title}
    </Link>
    {note.leaver || note.date ? <Text>{[note.leaver ? `From ${note.leaver}` : '', note.date ?? ''].filter(Boolean).join(', ')}</Text> : null}
    {note.sections.length === 0 ? (
      <Text>{note.excerpt || 'Open the page to read it.'}</Text>
    ) : (
      note.sections.map((section) => (
        <Stack key={section.itemTitle} space="space.050">
          <Heading size="xsmall">{section.itemTitle}</Heading>
          {section.answers.map((entry) => (
            <Stack key={entry.question} space="space.025">
              <Text>{entry.question}</Text>
              <Text>{entry.answer}</Text>
            </Stack>
          ))}
        </Stack>
      ))
    )}
  </Stack>
);

export const FindHandover = () => {
  // Uncontrolled for the same reason as the interview box: a controlled value drops keystrokes in UI Kit.
  const query = useRef('');
  const [notes, setNotes] = useState<HandoverNote[]>();
  const [searched, setSearched] = useState('');
  const search = useAction<HandoverNote[]>('findHandovers', (found) => setNotes(found));

  const run = async () => {
    const asked = query.current.trim();
    setSearched(asked);
    await search.run({ query: asked });
  };

  return (
    <Stack space="space.200">
      <Heading size="large">Taking over from someone?</Heading>
      <Text>
        Search the handovers people have published. Try a system, a page title or a work item, for example "payout" or "PAY-4". Leave it
        empty to list the latest handovers. You only see handovers you could open in Confluence.
      </Text>
      <Inline space="space.100" alignBlock="end">
        <Stack space="space.050">
          <Label labelFor="query">What are you looking for</Label>
          <Textfield
            id="query"
            name="query"
            onChange={(e) => {
              query.current = String(e.target.value ?? '');
            }}
          />
        </Stack>
        <Button appearance="primary" isDisabled={search.busy} onClick={() => void run()}>
          {search.busy ? 'Searching' : 'Search'}
        </Button>
      </Inline>
      {search.error ? (
        <SectionMessage appearance="error">
          <Text>{search.error}</Text>
        </SectionMessage>
      ) : null}
      {notes && notes.length === 0 ? (
        <Text>{searched ? `No published handover mentions "${searched}" that you can see.` : 'No published handovers that you can see yet.'}</Text>
      ) : null}
      {notes?.map((note) => <Note key={note.pageId} note={note} />)}
    </Stack>
  );
};
