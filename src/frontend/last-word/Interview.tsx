import { useRef, useState } from 'react';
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
interface Props {
  handover: Handover;
  onChanged: (view: HandoverView) => void;
  // Called once Rovo has opened, so the page can start re-reading answers the agent saves.
  onRovoOpened: () => void;
}

// A draft belongs to the question it was typed for. If that question gets answered elsewhere (in Rovo) while the
// person is typing, the draft is kept but can't be saved onto whichever question is next.
interface Draft {
  questionId: string;
  text: string;
}

const NO_DRAFT: Draft = { questionId: '', text: '' };

export const Interview = ({ handover, onChanged, onRovoOpened }: Props) => {
  const [draft, setDraft] = useState<Draft>(NO_DRAFT);
  const [rovoError, setRovoError] = useState<string>();
  // The draft is cleared in the same update that brings the next question. Clearing it afterwards would show the
  // saved draft against the next question for a moment, with the "already answered" warning.
  const clearOnSave = useRef(false);
  const save = useAction<HandoverView>('answerQuestion', (view) => {
    if (clearOnSave.current) setDraft(NO_DRAFT);
    onChanged(view);
  });
  const [current] = nextQuestions(handover, 1);

  const hasDraft = draft.text.trim() !== '';
  const stale = hasDraft && draft.questionId !== current?.questionId;
  const staleQuestion = stale ? handover.questions.find((q) => q.id === draft.questionId) : undefined;
  const clearDraft = () => setDraft(NO_DRAFT);

  const answer = async (payload: { skip: true } | { answer: string }) => {
    if (!current) return;
    // Skipping leaves a draft for some other question alone.
    clearOnSave.current = !stale;
    await save.run({ questionId: current.questionId, ...payload });
  };

  const openRovo = async () => {
    try {
      await rovo.open({ type: 'forge', agentKey: AGENT_KEY, agentName: AGENT_NAME, prompt: 'Start my handover interview.' });
      onRovoOpened();
    } catch {
      setRovoError('Rovo is not available here. Answer the questions on this page instead.');
    }
  };

  const staleNotice = stale ? (
    <SectionMessage appearance="warning" title="Your draft is for a question that is already answered">
      <Stack space="space.100">
        <Text>
          {staleQuestion
            ? `You were writing about "${staleQuestion.text}", which has since been answered or skipped. Your draft is kept until you use it or clear it.`
            : 'The question you were writing about has since been answered or skipped. Your draft is kept until you use it or clear it.'}
        </Text>
        {!current ? <Text>{draft.text}</Text> : null}
        <ButtonGroup label="Draft actions">
          {current ? (
            <Button onClick={() => setDraft({ questionId: current.questionId, text: draft.text })}>Use it for the next question</Button>
          ) : null}
          <Button appearance="subtle" onClick={clearDraft}>Clear draft</Button>
        </ButtonGroup>
      </Stack>
    </SectionMessage>
  ) : null;

  if (!current) {
    return (
      <Stack space="space.150">
        <SectionMessage appearance="success" title="Interview finished">
          <Text>Every question has an answer or was skipped. Publish your handover below.</Text>
        </SectionMessage>
        {staleNotice}
      </Stack>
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
      {staleNotice}
      <TextArea
        name="answer"
        value={draft.text}
        placeholder="Write it the way you'd explain it to whoever picks this up."
        onChange={(event) =>
          // Typing into a draft that belongs to an older question edits that draft; it only follows the current question once empty.
          setDraft((previous) => ({ questionId: stale ? previous.questionId : current.questionId, text: event.target.value }))
        }
      />
      {save.error ? <SectionMessage appearance="error"><Text>{save.error}</Text></SectionMessage> : null}
      {rovoError ? <SectionMessage appearance="warning"><Text>{rovoError}</Text></SectionMessage> : null}
      <ButtonGroup label="Answer actions">
        <Button appearance="primary" isDisabled={save.busy || !hasDraft || stale} onClick={() => void answer({ answer: draft.text })}>
          Save and next
        </Button>
        <Button isDisabled={save.busy} onClick={() => void answer({ skip: true })}>
          Skip
        </Button>
        <Button appearance="subtle" onClick={() => void openRovo()}>
          Answer in Rovo chat instead
        </Button>
      </ButtonGroup>
    </Stack>
  );
};
