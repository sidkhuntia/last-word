import React, { useState } from 'react';
import ForgeReconciler, { Box, Button, ButtonGroup, Heading, SectionMessage, Spinner, Stack, Tab, TabList, TabPanel, Tabs, Text } from '@forge/react';
import type { HandoverView } from '../../handover/service';
import { coveredItemIds, itemsToPrepare } from '../../handover/progress';
import { DiscardModal } from './DiscardModal';
import { FindHandover } from './FindHandover';
import { useAction, useResolver } from './hooks';
import { Interview } from './Interview';
import { ItemList } from './ItemList';
import { Progress } from './Progress';
import { Publish } from './Publish';
import { useRovoWatch } from './useRovoWatch';

const Intro = ({ onMap, busy, error }: { onMap: () => void; busy: boolean; error?: string }) => (
  <Stack space="space.200">
    <Heading size="large">Leave nothing only in your head</Heading>
    <Text>
      Last Word finds the pages, open work and goals that only you have worked on, asks you a few specific questions about each,
      and turns your answers into a handover page. Only you can see your draft until you publish it.
    </Text>
    {error ? <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage> : null}
    <Button appearance="primary" isDisabled={busy} onClick={onMap}>
      {busy ? 'Mapping your work' : 'Map my work'}
    </Button>
  </Stack>
);

const MyHandover = () => {
  const state = useResolver<HandoverView>('getHandover');
  const map = useAction<HandoverView>('mapWork', state.setData);
  const prepare = useAction<HandoverView>('prepareQuestions', state.setData);
  const discard = useAction<HandoverView>('discard', (view) => {
    setConfirmingDiscard(false);
    rovoWatch.stop();
    state.setData(view);
  });
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  // Answers given in Rovo chat land in the same record, so re-read it quietly (no spinner, no lost typing).
  const rovoWatch = useRovoWatch(() => state.reload(true));

  const refresh = async () => {
    setRefreshing(true);
    await state.reload(true);
    setRefreshing(false);
  };

  if (!state.data) return state.error ? <SectionMessage appearance="error"><Text>{state.error}</Text></SectionMessage> : <Spinner label="Loading" />;

  const { handover, summary } = state.data;
  if (!handover || !summary) return <Intro onMap={() => void map.run()} busy={map.busy} error={map.error} />;

  const covered = coveredItemIds(handover);
  const newItems = itemsToPrepare(handover).length;
  const error = map.error ?? prepare.error;

  return (
    <Stack space="space.300">
      <Progress summary={summary} />
      {handover.gaps.length ? (
        <SectionMessage appearance="warning" title="Some of your work could not be read">
          <Stack space="space.050">{handover.gaps.map((gap) => <Text key={gap}>{gap}</Text>)}</Stack>
        </SectionMessage>
      ) : null}
      {error ? <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage> : null}

      {handover.questions.length === 0 ? (
        <Stack space="space.100">
          <Text>Last Word writes one or two questions about each item only you know, starting with the riskiest.</Text>
          <ButtonGroup label="Prepare">
            <Button appearance="primary" isDisabled={prepare.busy} onClick={() => void prepare.run()}>
              {prepare.busy ? 'Writing questions' : 'Prepare questions'}
            </Button>
          </ButtonGroup>
        </Stack>
      ) : handover.published ? null : (
        <Interview handover={handover} onChanged={state.setData} onRovoOpened={rovoWatch.watch} />
      )}

      {handover.questions.length > 0 && !handover.published && newItems > 0 ? (
        <Stack space="space.100">
          <Text>Mapping found items that have no questions yet.</Text>
          <ButtonGroup label="Prepare new">
            <Button isDisabled={prepare.busy} onClick={() => void prepare.run()}>
              {prepare.busy ? 'Writing questions' : `Prepare questions for ${newItems} new ${newItems === 1 ? 'item' : 'items'}`}
            </Button>
          </ButtonGroup>
        </Stack>
      ) : null}

      {handover.questions.some((q) => q.answer) || handover.published ? (
        <Stack space="space.100">
          <Heading size="medium">Publish</Heading>
          <Publish handover={handover} onChanged={state.setData} />
        </Stack>
      ) : null}

      <Stack space="space.100">
        <Heading size="medium">Your work</Heading>
        <ItemList items={handover.items} covered={covered} />
      </Stack>

      <ButtonGroup label="Draft actions">
        <Button isDisabled={map.busy || Boolean(handover.published)} onClick={() => void map.run()}>
          {map.busy ? 'Mapping' : 'Map again'}
        </Button>
        <Button isDisabled={refreshing} onClick={() => void refresh()}>
          {refreshing ? 'Refreshing' : 'Refresh'}
        </Button>
        <Button appearance="subtle" isDisabled={discard.busy} onClick={() => setConfirmingDiscard(true)}>
          Delete my draft
        </Button>
      </ButtonGroup>
      <DiscardModal
        open={confirmingDiscard}
        busy={discard.busy}
        error={discard.error}
        onClose={() => setConfirmingDiscard(false)}
        onConfirm={() => void discard.run()}
      />
    </Stack>
  );
};

const App = () => (
  <Tabs id="last-word-tabs">
    <TabList>
      <Tab>My handover</Tab>
      <Tab>Find a handover</Tab>
    </TabList>
    <TabPanel>
      <Box paddingBlockStart="space.300">
        <MyHandover />
      </Box>
    </TabPanel>
    <TabPanel>
      <Box paddingBlockStart="space.300">
        <FindHandover />
      </Box>
    </TabPanel>
  </Tabs>
);

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
