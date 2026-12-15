import { Box, Heading, Inline, Lozenge, ProgressBar, Stack, Text, xcss } from '@forge/react';
import type { HandoverSummary } from '../../shared/types';

const countStyle = xcss({ padding: 'space.150', borderRadius: 'border.radius.200', backgroundColor: 'color.background.neutral' });

const Count = ({ label, value, danger }: { label: string; value: number; danger?: boolean }) => (
  <Box xcss={countStyle}>
    <Stack space="space.050">
      <Heading size="large">{String(value)}</Heading>
      <Inline space="space.050" alignBlock="center">
        <Text>{label}</Text>
        {danger && value > 0 ? <Lozenge appearance="removed">at risk</Lozenge> : null}
      </Inline>
    </Stack>
  </Box>
);

// The number the demo is built around: how many things still live only in this person's head.
export const Progress = ({ summary }: { summary: HandoverSummary }) => {
  const fraction = summary.questions === 0 ? 0 : (summary.answered + summary.skipped) / summary.questions;
  return (
    <Stack space="space.150">
      <Inline space="space.150" shouldWrap>
        <Count label="items mapped" value={summary.items} />
        <Count label="only you know" value={summary.onlyYou} />
        <Count label="still only in your head" value={summary.onlyYouUncovered} danger />
        <Count label={`of ${summary.questions} questions answered`} value={summary.answered} />
      </Inline>
      {summary.questions > 0 ? <ProgressBar value={fraction} ariaLabel="Interview progress" /> : null}
      {summary.onlyYou > 0 && summary.onlyYouUncovered === 0 ? <Lozenge appearance="success">Everything only you knew is written down</Lozenge> : null}
    </Stack>
  );
};
