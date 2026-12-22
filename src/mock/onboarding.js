// Sample seller onboarding checklist. Steps and hints are placeholders.

/** @type {any[]} */
export const ONBOARDING_STEPS = [
  {
    id: 'ob-1',
    title: 'Claim your seller handle',
    description: 'Pick the handle buyers will look up. Sample handle: @loomandlane.',
    required: true,
    done: true,
  },
  {
    id: 'ob-2',
    title: 'Add business details',
    description: 'Business name, category and city. Sample details only.',
    required: true,
    done: true,
  },
  {
    id: 'ob-3',
    title: 'Verify your identity',
    description: 'A masked ID check. Vouch keeps only the last 4 digits, never the full number.',
    required: true,
    done: true,
  },
  {
    id: 'ob-4',
    title: 'Add a payout account',
    description: 'Used for refunds. The UPI ID stays masked in the preview.',
    required: true,
    done: false,
  },
  {
    id: 'ob-5',
    title: 'Add your first order',
    description: 'Add an order so the buyer can confirm delivery and build your record.',
    required: true,
    done: false,
  },
  {
    id: 'ob-6',
    title: 'Turn on two-step sign-in',
    description: 'Recommended for every seller. Sample step only.',
    required: false,
    done: false,
  },
];
