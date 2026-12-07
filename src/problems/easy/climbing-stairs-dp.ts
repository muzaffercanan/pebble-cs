import type { AnimationStep, ArrayPointer, ProblemDefinition, TileState } from '../../engine/types';

export interface ClimbingStairsInput {
  n: number;
}

export type ClimbingStairsOutput = number;

export const climbingStairsDp: ProblemDefinition<ClimbingStairsInput, ClimbingStairsOutput> = {
  slug: 'climbing-stairs-dp',
  title: 'Climbing Stairs DP Table',
  hook: 'Count ways to climb n stairs by adding the two steps just behind each landing.',
  course: 'dynamic-programming',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'To land on stair s, your very last move had to be either a 1-step hop from stair s - 1 or a 2-step leap from stair s - 2. That splits every valid path to s into two non-overlapping groups, so the total is simply dp[s - 1] + dp[s - 2]. Filling the row from left to right computes each stair once instead of repeating recursive branches.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(n)',
  pseudocode: [
    'dp = array(n + 1)',
    'dp[0] = 1; dp[1] = 1',
    'for step = 2 to n:',
    '  dp[step] = dp[step - 1] + dp[step - 2]',
    'return dp[n]',
  ],
  presets: [
    {
      id: 'five-stairs',
      label: '5 stairs',
      input: { n: 5 },
    },
    {
      id: 'seven-stairs',
      label: '7 stairs',
      input: { n: 7 },
    },
    {
      id: 'two-stairs',
      label: 'Small (2 stairs)',
      input: { n: 2 },
    },
  ],
  generate(input) {
    const n = Math.max(0, input.n);
    const dp: (number | null)[] = Array(n + 1).fill(null);
    const steps: AnimationStep[] = [];

    const formatValues = (): (number | string)[] => dp.map((v) => (v === null ? '?' : v));

    const buildStates = (
      activeIdx: number | null,
      settledUpTo: number,
      done = false,
    ): TileState[] =>
      dp.map((_, idx) => {
        if (done) {
          return idx === n ? 'found' : 'muted';
        }
        if (idx === activeIdx) return 'active';
        if (activeIdx !== null && (idx === activeIdx - 1 || idx === activeIdx - 2)) {
          return 'compare';
        }
        if (idx <= settledUpTo) return 'found';
        return 'idle';
      });

    dp[0] = 1;
    if (n >= 1) {
      dp[1] = 1;
    }

    const seedPointers: ArrayPointer[] = [{ index: 0, label: '0', tone: 'mint' }];
    if (n >= 1) {
      seedPointers.push({ index: 1, label: '1', tone: 'mint' });
    }

    steps.push({
      title: n >= 1 ? 'Seed base cases dp[0] = 1, dp[1] = 1' : 'Seed base case dp[0] = 1',
      caption:
        n >= 1
          ? 'There is 1 way to stand at ground level (do nothing) and 1 way to reach stair 1 (a single 1-step hop). Remaining stairs start unknown.'
          : 'There is 1 way to stand at stair 0 by taking zero steps.',
      codeLine: 2,
      scene: {
        kind: 'array',
        values: formatValues(),
        states: buildStates(null, Math.min(1, n)),
        pointers: seedPointers,
        aux: [
          { label: 'Goal', value: `stair ${n}`, tone: 'highlight' },
          { label: 'Moves', value: '+1 or +2 steps' },
        ],
      },
    });

    for (let step = 2; step <= n; step++) {
      const fromOne = dp[step - 1] ?? 0;
      const fromTwo = dp[step - 2] ?? 0;
      dp[step] = fromOne + fromTwo;

      steps.push({
        title: `Stair ${step}: ${fromOne} + ${fromTwo} = ${dp[step]} ways`,
        caption: `You can reach stair ${step} with a 1-step hop from stair ${step - 1} (${fromOne} ways) or a 2-step leap from stair ${step - 2} (${fromTwo} ways), totaling ${dp[step]}.`,
        codeLine: 4,
        scene: {
          kind: 'array',
          values: formatValues(),
          states: buildStates(step, step - 1),
          pointers: [
            { index: step - 2, label: '-2', tone: 'peach' },
            { index: step - 1, label: '-1', tone: 'lemon' },
            { index: step, label: `s=${step}`, tone: 'sky' },
          ],
          aux: [
            {
              label: `dp[${step}]`,
              value: `${fromOne} + ${fromTwo} = ${dp[step]}`,
              tone: 'good',
            },
            { label: 'Progress', value: `stair ${step} of ${n}` },
          ],
        },
      });
    }

    const answer = dp[n] ?? 1;

    steps.push({
      title: `Total ways to climb ${n} stairs: ${answer}`,
      caption: `Read the final slot dp[${n}] = ${answer}. Every stair was filled in one pass using only the two entries right before it.`,
      codeLine: 5,
      scene: {
        kind: 'array',
        values: formatValues(),
        states: buildStates(null, n, true),
        pointers: [{ index: n, label: 'ans', tone: 'mint' }],
        aux: [
          { label: 'Stairs', value: String(n) },
          { label: 'Ways', value: String(answer), tone: 'good' },
        ],
      },
    });

    return { steps, output: answer };
  },
};
