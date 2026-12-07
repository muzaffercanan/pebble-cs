import type { AnimationStep, ProblemDefinition, TileState } from '../../engine/types';

export interface JumpGameInput {
  jumps: number[];
}

export type JumpGameOutput = boolean;

export const jumpGameGreedy: ProblemDefinition<JumpGameInput, JumpGameOutput> = {
  slug: 'jump-game-greedy',
  title: 'Farthest Reach (Jump Game)',
  hook: 'Track the farthest stone you can land on instead of simulating every jump path.',
  course: 'greedy',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Picture stepping stones across a creek where each stone tells you the longest leap it allows. You never need to decide which exact stones to visit—just keep pushing your farthest reachable horizon forward as you walk. If your footsteps ever step past that horizon, a gap blocks the finish; if the horizon hits the far bank, the crossing is guaranteed.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'reach = 0',
    'for i = 0 to jumps.length - 1:',
    '  if i > reach: return false',
    '  reach = max(reach, i + jumps[i])',
    '  if reach >= jumps.length - 1: return true',
    'return true',
  ],
  presets: [
    {
      id: 'reachable',
      label: 'Reachable [2,3,1,1,4]',
      input: { jumps: [2, 3, 1, 1, 4] },
    },
    {
      id: 'zero-trap',
      label: 'Zero trap [3,2,1,0,4]',
      input: { jumps: [3, 2, 1, 0, 4] },
    },
    {
      id: 'single-leap',
      label: 'Single leap [4,0,0,0,1]',
      input: { jumps: [4, 0, 0, 0, 1] },
    },
  ],
  generate(input) {
    const { jumps } = input;
    const n = jumps.length;
    const goal = n - 1;
    const steps: AnimationStep[] = [];
    let reach = 0;

    const buildStates = (
      current: number,
      maxReach: number,
      mode: 'scan' | 'stuck' | 'won',
    ): TileState[] =>
      jumps.map((_, idx) => {
        if (mode === 'won') {
          if (idx === goal || idx === current) return 'found';
          return idx <= maxReach ? 'compare' : 'idle';
        }
        if (mode === 'stuck') {
          if (idx === current) return 'rejected';
          return idx <= maxReach ? 'muted' : 'idle';
        }
        if (idx === current) return 'active';
        if (idx <= maxReach) return 'compare';
        return 'idle';
      });

    steps.push({
      title: 'Start at index 0',
      caption: `Begin on stone 0 with reach = 0. Our goal is to push reach to at least index ${goal}.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: jumps,
        states: buildStates(0, 0, 'scan'),
        pointers: [{ index: 0, label: 'reach', tone: 'mint' }],
        aux: [
          { label: 'Reach', value: '0', tone: 'highlight' },
          { label: 'Goal', value: `idx ${goal}` },
        ],
      },
    });

    for (let i = 0; i < n; i += 1) {
      if (i > reach) {
        steps.push({
          title: `Stranded before index ${i}`,
          caption: `Index ${i} lies beyond our farthest reach (${reach}). No sequence of earlier jumps can cross this gap.`,
          codeLine: 3,
          scene: {
            kind: 'array',
            values: jumps,
            states: buildStates(i, reach, 'stuck'),
            pointers: [
              { index: reach, label: 'reach', tone: 'peach' },
              { index: i, label: 'i', tone: 'sky' },
            ],
            aux: [
              { label: 'Index', value: String(i) },
              { label: 'Max Reach', value: String(reach), tone: 'highlight' },
              { label: 'Result', value: 'false' },
            ],
          },
        });
        return { steps, output: false };
      }

      const candidate = i + jumps[i];
      const extended = candidate > reach;
      reach = Math.max(reach, candidate);
      const clampedReach = Math.min(reach, goal);

      if (reach >= goal) {
        steps.push({
          title: `Index ${i} reaches the finish`,
          caption: `From index ${i} with jump ${jumps[i]}, we can reach index ${candidate} >= ${goal}. The last stone is within range!`,
          codeLine: 5,
          scene: {
            kind: 'array',
            values: jumps,
            states: buildStates(i, clampedReach, 'won'),
            pointers: [
              { index: i, label: 'i', tone: 'sky' },
              { index: goal, label: 'goal', tone: 'mint' },
            ],
            aux: [
              { label: 'i + jump', value: `${i} + ${jumps[i]} = ${candidate}`, tone: 'good' },
              { label: 'Max Reach', value: String(reach), tone: 'good' },
              { label: 'Result', value: 'true', tone: 'good' },
            ],
          },
        });
        return { steps, output: true };
      }

      steps.push({
        title: extended
          ? `Extend reach to index ${reach}`
          : `Inspect index ${i} (reach stays ${reach})`,
        caption: extended
          ? `Stone ${i} lets us leap ${jumps[i]} steps to index ${candidate}, pushing our horizon forward to ${reach}.`
          : `Stone ${i} reaches at most ${candidate}, which does not beat our current horizon of ${reach}.`,
        codeLine: 4,
        scene: {
          kind: 'array',
          values: jumps,
          states: buildStates(i, clampedReach, 'scan'),
          pointers: [
            { index: i, label: 'i', tone: 'sky' },
            { index: clampedReach, label: 'reach', tone: 'mint' },
          ],
          aux: [
            { label: 'i + jump', value: `${i} + ${jumps[i]} = ${candidate}` },
            {
              label: 'Max Reach',
              value: String(reach),
              tone: extended ? 'highlight' : 'default',
            },
            { label: 'Goal', value: `idx ${goal}` },
          ],
        },
      });
    }

    return { steps, output: true };
  },
};
