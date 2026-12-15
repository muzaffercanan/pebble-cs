import type { AnimationStep, AuxItem, GridCellState, ProblemDefinition } from '../../engine/types';

export interface SubsetSumInput {
  nums: number[];
  target: number;
}

export interface SubsetSumOutput {
  possible: boolean;
  subset: number[];
}

const PSEUDOCODE = [
  'init dp[0..n][0] = true; dp[0][1..T] = false',
  'for i = 1 to n (let x = nums[i - 1]):',
  '  for s = 1 to T:',
  '    skip = dp[i - 1][s]',
  '    take = (x <= s) ? dp[i - 1][s - x] : false',
  '    dp[i][s] = skip || take',
  'if dp[n][T]: trace back chosen subset',
];

export const subsetSumDpGrid: ProblemDefinition<SubsetSumInput, SubsetSumOutput> = {
  slug: 'subset-sum-dp-grid',
  title: 'Subset Sum Boolean Table',
  hook: 'Fill a true/false grid to test whether any subset hits an exact target sum without checking all 2^n subsets.',
  course: 'dynamic-programming',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'Testing every subset branches exponentially, yet the sums we care about stay bounded between 0 and target. Each row asks whether sum s can be built using only the first i numbers: copy True/False from directly above to skip the new number, or step left by x in the row above to see if s - x was already reachable.',
  timeComplexity: 'O(n * target)',
  spaceComplexity: 'O(n * target)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'exact-hit',
      label: 'Target 7 from [3, 2, 4, 5]',
      input: { nums: [3, 2, 4, 5], target: 7 },
    },
    {
      id: 'impossible-parity',
      label: 'Impossible Odd Sum (Evens Only)',
      input: { nums: [2, 4, 6], target: 7 },
    },
    {
      id: 'skip-greedy-trap',
      label: 'Skip First Big Item (T=9)',
      input: { nums: [6, 4, 5], target: 9 },
    },
  ],
  generate(input) {
    const { nums, target } = input;
    const n = nums.length;
    const dp: boolean[][] = Array.from({ length: n + 1 }, () =>
      Array.from({ length: target + 1 }, (__, s) => s === 0),
    );
    const filled: boolean[][] = Array.from({ length: n + 1 }, (_, r) =>
      Array.from({ length: target + 1 }, (__, s) => r === 0 || s === 0),
    );
    const rowLabels = ['0: ∅', ...nums.map((x, idx) => `${idx + 1}: +${x}`)];
    const colLabels = Array.from({ length: target + 1 }, (_, s) => `s=${s}`);
    const steps: AnimationStep[] = [];

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      opts: {
        active?: [number, number][];
        parents?: [number, number][];
        aux?: AuxItem[];
      } = {},
    ) => {
      const activeSet = new Set((opts.active ?? []).map(([r, c]) => `${r},${c}`));
      const parentSet = new Set((opts.parents ?? []).map(([r, c]) => `${r},${c}`));
      const cells = dp.map((row, r) =>
        row.map((val, c) => {
          const key = `${r},${c}`;
          const isFilled = filled[r][c];
          let state: GridCellState = isFilled ? (val ? 'done' : 'blocked') : 'idle';
          if (parentSet.has(key)) state = 'parent';
          if (activeSet.has(key)) state = 'active';
          return { value: isFilled ? (val ? 'T' : 'F') : '·', state };
        }),
      );
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'grid',
          rowLabels,
          colLabels,
          cells,
          aux: [
            { label: 'Nums', value: `[${nums.join(', ')}]` },
            { label: 'Target', value: String(target) },
            ...(opts.aux ?? []),
          ],
        },
      });
    };

    pushStep(
      'Seed empty-sum column and row 0',
      'Sum 0 is always reachable using the empty subset (T in col 0). With 0 numbers, every sum s >= 1 is unreachable (F in row 0).',
      1,
      { aux: [{ label: 'Base', value: 'dp[*][0] = T' }] },
    );

    for (let i = 1; i <= n; i++) {
      const x = nums[i - 1];
      for (let s = 1; s <= target; s++) {
        const skip = dp[i - 1][s];
        const canTake = x <= s;
        const take = canTake ? dp[i - 1][s - x] : false;
        const val = skip || take;
        dp[i][s] = val;
        filled[i][s] = true;

        const parents: [number, number][] = [[i - 1, s]];
        if (canTake) parents.push([i - 1, s - x]);

        let caption: string;
        if (!canTake) {
          caption = `${x} exceeds sum ${s}, so we cannot include it. Copy skip cell dp[${i - 1}][${s}] = ${skip ? 'T' : 'F'}.`;
        } else if (skip && take) {
          caption = `Both skipping (${skip ? 'T' : 'F'}) and taking ${x} from dp[${i - 1}][${s - x}] reach ${s}, so dp[${i}][${s}] = T.`;
        } else if (take) {
          caption = `Taking ${x} pairs with reachable remainder dp[${i - 1}][${s - x}] = T to hit ${s}, flipping cell to T.`;
        } else if (skip) {
          caption = `Remainder ${s - x} is unreachable, yet skipping ${x} keeps dp[${i - 1}][${s}] = T alive.`;
        } else {
          caption = `Neither skipping ${x} nor taking it (dp[${i - 1}][${s - x}] = F) builds ${s}, so dp[${i}][${s}] = F.`;
        }

        pushStep(
          `Num ${x} at sum ${s} → ${val ? 'T' : 'F'}`,
          caption,
          canTake ? 6 : 4,
          {
            active: [[i, s]],
            parents,
            aux: [
              { label: 'Skip', value: skip ? 'T' : 'F' },
              {
                label: `Take ${x}`,
                value: canTake ? (take ? 'T' : 'F') : `${x} > ${s}`,
                tone: take ? 'good' : val ? 'default' : 'highlight',
              },
            ],
          },
        );
      }
    }

    const possible = dp[n][target];
    const subset: number[] = [];
    const takenCells: [number, number][] = [];
    const skipPathCells: [number, number][] = [];

    if (possible) {
      let rem = target;
      for (let i = n; i >= 1; i--) {
        if (!dp[i - 1][rem]) {
          takenCells.push([i, rem]);
          subset.push(nums[i - 1]);
          rem -= nums[i - 1];
        } else {
          skipPathCells.push([i, rem]);
        }
      }
      skipPathCells.push([0, rem]);
      subset.reverse();
    }

    pushStep(
      possible ? `Target ${target} reachable: [${subset.join(' + ')}]` : `Target ${target} is unreachable`,
      possible
        ? `dp[${n}][${target}] is T. Tracing backward highlights the chosen numbers (${subset.join(' + ')} = ${target}) in yellow.`
        : `dp[${n}][${target}] is F, proving no subset of [${nums.join(', ')}] sums to ${target}.`,
      7,
      {
        active: possible ? takenCells : [],
        parents: possible ? skipPathCells : [],
        aux: [
          { label: 'Reachable', value: possible ? 'Yes' : 'No', tone: possible ? 'good' : 'highlight' },
          { label: 'Subset', value: possible ? subset.join(' + ') : 'none', tone: possible ? 'good' : 'default' },
        ],
      },
    );

    return { steps, output: { possible, subset } };
  },
};
