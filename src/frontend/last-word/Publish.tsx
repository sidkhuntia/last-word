import { useState } from 'react';
import { Button, Checkbox, Link, SectionMessage, Select, Stack, Text, UserPicker } from '@forge/react';
import type { HandoverView } from '../../handover/service';
import type { Handover } from '../../shared/types';
import type { SpaceSummary } from '../../clients/confluence';
import { useAction, useResolver } from './hooks';

type Published = HandoverView & { notesAdded: number; notesFailed: number };

export const Publish = ({ handover, onChanged }: { handover: Handover; onChanged: (view: HandoverView) => void }) => {
  const spaces = useResolver<SpaceSummary[]>('listSpaces');
  const [spaceId, setSpaceId] = useState<string>();
  const [successorId, setSuccessorId] = useState<string>();
  const [addNotes, setAddNotes] = useState(true);
  const [result, setResult] = useState<Published>();
  const publish = useAction<Published>('publish', (view) => {
    setResult(view);
    onChanged(view);
  });

  if (handover.published) {
    return (
      <SectionMessage appearance="success" title="Handover published">
        <Stack space="space.100">
          <Text>
            <Link href={handover.published.url} openNewTab>{handover.published.title}</Link>
          </Text>
          <Text>
            {result?.notesFailed
              ? `Notes added to ${result.notesAdded} pages and work items. ${result.notesFailed} could not be added, usually because you can't comment there.`
              : `Notes added to ${handover.published.notesAdded} pages and work items.`}
          </Text>
        </Stack>
      </SectionMessage>
    );
  }

  const answered = handover.questions.filter((q) => q.answer).length;
  const options = (spaces.data ?? []).map((space) => ({ label: `${space.name} (${space.key})`, value: space.id }));

  return (
    <Stack space="space.150">
      <Text>
        Last Word creates a handover page with your answers, and adds a short note pointing to it on every page and work item you
        answered about.
      </Text>
      <Select
        inputId="space"
        placeholder={spaces.loading ? 'Loading spaces' : 'Choose a space'}
        options={options}
        onChange={(option: { value: string } | null) => setSpaceId(option?.value)}
      />
      <UserPicker
        name="successor"
        label="Who is picking this up? (optional)"
        onChange={(user: { id: string } | null) => setSuccessorId(user?.id)}
      />
      <Checkbox
        name="addNotes"
        label="Add a note to each page and work item I answered about"
        isChecked={addNotes}
        onChange={() => setAddNotes((value) => !value)}
      />
      {spaces.error ? <SectionMessage appearance="error"><Text>{spaces.error}</Text></SectionMessage> : null}
      {publish.error ? <SectionMessage appearance="error"><Text>{publish.error}</Text></SectionMessage> : null}
      <Button
        appearance="primary"
        isDisabled={!spaceId || answered === 0 || publish.busy}
        onClick={() => void publish.run({ spaceId, successorId, addNotes })}
      >
        {publish.busy ? 'Publishing' : `Publish handover (${answered} answers)`}
      </Button>
    </Stack>
  );
};
