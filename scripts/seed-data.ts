// The demo story: Priya runs payments operations and leaves on Friday. Most of what she knows sits in pages and
// work items nobody else has touched. Two pages are shared with Marco, so the map shows the contrast.

export interface SeedPage {
  title: string;
  body: string;
  // Marco edits the page after Priya creates it, so it is not "only Priya".
  sharedWithTeammate?: boolean;
}

export interface SeedIssue {
  summary: string;
  description: string;
  teammateComment?: string;
}

export const PAGES: SeedPage[] = [
  {
    title: 'Billing export runbook',
    body: '<p>The billing export runs every night and sends a CSV to finance.</p><ol><li>Check the export job finished.</li><li>If the bank file is missing, rerun the job.</li><li>Email finance when it is late.</li></ol><p>Known issue: the job sometimes runs twice after a deploy.</p>',
  },
  {
    title: 'Payout retry design notes',
    body: '<p>Failed payouts are retried three times with backoff. We chose three after the March incident.</p><p>Open question: should retries pause during the bank maintenance window?</p>',
  },
  {
    title: 'Vendor contract renewals 2027',
    body: '<p>Contracts up for renewal next year: the card processor in April, the fraud screening vendor in June.</p><p>Negotiation notes are in my inbox.</p>',
  },
  {
    title: 'Quarter-end reconciliation steps',
    body: '<p>At quarter end, reconcile the ledger against the processor report. The mismatch report needs a manual fix for refunds issued across midnight.</p>',
  },
  {
    title: 'Payments team onboarding',
    body: '<p>Welcome to payments. Read the architecture overview, then shadow the on-call rotation for a week.</p>',
    sharedWithTeammate: true,
  },
  {
    title: 'Payments on-call rotation',
    body: '<p>The rotation changes every Monday. Escalate to the team lead after 30 minutes.</p>',
    sharedWithTeammate: true,
  },
];

export const ISSUES: SeedIssue[] = [
  { summary: 'Retry failed payouts after bank timeouts', description: 'Half done. The retry worker is on a branch, waiting on a decision about the maintenance window.' },
  { summary: 'Move billing export to the new scheduler', description: 'The old cron host is being retired at the end of the quarter.' },
  { summary: 'Renew card processor contract', description: 'Renewal due in April. Pricing tiers changed last year.' },
  {
    summary: 'Fix refund rounding in quarter-end report',
    description: 'Refunds across midnight are counted twice.',
    teammateComment: 'I hit this too last quarter. Happy to pair on it.',
  },
];

export const TEAMMATE_EDIT = '<p><em>Updated by the team.</em></p>';
