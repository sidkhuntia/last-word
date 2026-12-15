import { useState } from 'react';
import { rovo } from '@forge/bridge';
import { Button, ButtonGroup, Heading, Inline, Link, Lozenge, SectionMessage, Stack, Text, TextArea } from '@forge/react';
import { nextQuestions } from '../../handover/progress';
import type { HandoverView } from '../../handover/service';
import type { Handover } from '../../shared/types';
import { useAction } from './hooks';

export const AGENT_KEY = 'last-word-agent';
export const AGENT_NAME = 'Last Word';

// The in-page interview always works. Rovo is offered beside it because talking it through is faster, but a site
// without Rovo still gets a full handover.
export const Interview = ({ handover, onChanged }: { handover: Handover; onChanged: (view: HandoverView) => void }) => {
  const [draft, setDraft] = useState('');
  const [rovoError, setRovoError] = useState<string>();
  const save = useAction<HandoverView>('answerQuestion', (view) => {
    setDraft('');
    onChanged(view);
  });
  const [current] = nextQuestions(handover, 1);

  const openRovo = async () => {
    try {
      await rovo.open({ type: 'forge', agentKey: AGENT_KEY, agentName: AGENT_NAME, prompt: 'Start my handover interview.' });
    } catch {
      setRovoError('Rovo is not available here. Answer the questions on this page instead.');
    }
  };

  if (!current) {
    return (
      <SectionMessage appearance="success" title="Interview finished">
        <Text>Every question has an answer or was skipped. Publish your handover below.</Text>
      </SectionMessage>
    );
  }

  return (
    <Stack space="space.150">
      <Inline space="space.100" alignBlock="center">
        <Heading size="small">Next question</Heading>
        {current.onlyYou ? <Lozenge appearance="removed">Only you</Lozenge> : null}
      </Inline>
      <Text>
        About {current.itemUrl ? <Link href={current.itemUrl} openNewTab>{current.itemTitle}</Link> : current.itemTitle}
      </Text>
      <Text>{current.question}</Text>
      <TextArea
        name="answer"
        value={draft}
        placeholder="Write it the way you'd explain it to whoever picks this up."
        onChange={(event) => setDraft(event.target.value)}
      />
      {save.error ? <SectionMessage appearance="error"><Text>{save.error}</Text></SectionMessage> : null}
      {rovoError ? <SectionMessage appearance="warning"><Text>{rovoError}</Text></SectionMessage> : null}
      <ButtonGroup label="Answer actions">
        <Button
          appearance="primary"
          isDisabled={save.busy || !draft.trim()}
          onClick={() => void save.run({ questionId: current.questionId, answer: draft })}
        >
          Save and next
        </Button>
        <Button isDisabled={save.busy} onClick={() => void save.run({ questionId: current.questionId, skip: true })}>
          Skip
        </Button>
        <Button appearance="subtle" onClick={() => void openRovo()}>
          Answer in Rovo chat instead
        </Button>
      </ButtonGroup>
    </Stack>
  );
};
