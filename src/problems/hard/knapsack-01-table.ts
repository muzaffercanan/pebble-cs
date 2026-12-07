import type {
  AnimationStep,
  GridCellState,
  ProblemDefinition,
} from '../../engine/types';

export interface KnapsackItem {
  name: string;
  weight: number;
  value: number;
}

export interface KnapsackInput {
  capacity: number;
  items: KnapsackItem[];
}

export interface KnapsackOutput {
  maxValue: number;
  picked: string[];
}

export const knapsack01Table: ProblemDefinition<KnapsackInput, KnapsackOutput> = {
  slug: 'knapsack-01-table',
  title: '0/1 Knapsack Packing Grid',
  hook: 'Fill a backpack for maximum value by deciding whether each item is worth its weight.',
  course: 'dynamic-programming',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'Each cell dp[i][w] holds the best value using only the first i items within weight limit w. For item i, you have just two choices: skip it and copy the cell directly above, or pack it and add its value to the best score for the remaining capacity. Checking both choices row by row beats greedy ratios that leave awkward empty space.',
  timeComplexity: 'O(n * W)',
  spaceComplexity: 'O(n * W)',
  pseudocode: [
    'init dp[0..n][0..W] with 0 in row 0',
    'for i = 1 to n (item with weight wt, value val):',
    '  for w = 0 to W:',
    '    skip = dp[i - 1][w]',
    '    if wt <= w: take = val + dp[i - 1][w - wt]',
    '    dp[i][w] = max(skip, take)',
    'trace back from dp[n][W] to recover picked items',
  ],
  presets: [
    {
      id: 'camp-pack',
      label: 'Camp Pack (W=5)',
      input: {
        capacity: 5,
        items: [
          { name: 'Map', weight: 1, value: 2 },
          { name: 'Stove', weight: 2, value: 3 },
          { name: 'Tent', weight: 3, value: 5 },
        ],
      },
    },
    {
      id: 'greedy-trap',
      label: 'Greedy Trap (W=6)',
      input: {
        capacity: 6,
        items: [
          { name: 'Crown', weight: 4, value: 6 },
          { name: 'Gem', weight: 3, value: 4 },
          { name: 'Coin', weight: 3, value: 4 },
        ],
      },
    },
  ],
  generate(input) {
    const steps: AnimationStep[] = [];
    const n = input.items.length;
    const W = input.capacity;
    const dp: number[][] = Array.from({ length: n + 1 }, () =>
      Array.from({ length: W + 1 }, () => 0),
    );
    const filled: boolean[][] = Array.from({ length: n + 1 }, (_, r) =>
      Array.from({ length: W + 1 }, () => r === 0),
    );

    const rowLabels = [
      '0: none',
      ...input.items.map((it) => `${it.name} (${it.weight}kg,$${it.value})`),
    ];
    const colLabels = Array.from({ length: W + 1 }, (_, w) => `w=${w}`);

    const snapshot = (
      title: string,
      caption: string,
      codeLine: number,
      active?: [number, number],
      parents: [number, number][] = [],
      pathCells: [number, number][] = [],
      extraAux: { label: string; value: string; tone?: 'default' | 'highlight' | 'good' }[] = [],
    ) => {
      const parentSet = new Set(parents.map(([r, c]) => `${r},${c}`));
      const pathSet = new Set(pathCells.map(([r, c]) => `${r},${c}`));
      const cells = dp.map((row, r) =>
        row.map((val, c) => {
          let state: GridCellState = filled[r][c] ? 'done' : 'idle';
          if (pathSet.has(`${r},${c}`)) state = 'done';
          if (parentSet.has(`${r},${c}`)) state = 'parent';
          if (active && active[0] === r && active[1] === c) state = 'active';
          return { value: filled[r][c] || (active && active[0] === r && active[1] === c) ? val : '·', state };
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
            { label: 'Capacity', value: `${W} kg` },
            ...extraAux,
          ],
        },
      });
    };

    snapshot(
      'Initialize base row',
      'With 0 items available, every capacity column holds value 0.',
      1,
    );

    for (let i = 1; i <= n; i++) {
      const item = input.items[i - 1];
      for (let w = 0; w <= W; w++) {
        const skip = dp[i - 1][w];
        const canTake = item.weight <= w;
        const take = canTake ? item.value + dp[i - 1][w - item.weight] : -1;
        dp[i][w] = canTake ? Math.max(skip, take) : skip;
        filled[i][w] = true;

        const parents: [number, number][] = [[i - 1, w]];
        if (canTake) parents.push([i - 1, w - item.weight]);

        const caption = !canTake
          ? `${item.name} (${item.weight}kg) does not fit in w=${w}; copy skip value ${skip}.`
          : take > skip
            ? `Packing ${item.name} gives $${item.value} + dp[${i - 1}][${w - item.weight}] = $${take}, beating skip ($${skip}).`
            : `Skipping ${item.name} keeps $${skip}, matching or beating pack ($${take}).`;

        snapshot(
          `${item.name} at w=${w}`,
          caption,
          canTake ? 6 : 4,
          [i, w],
          parents,
          [],
          [
            { label: 'Skip', value: `$${skip}` },
            {
              label: 'Take',
              value: canTake ? `$${take}` : 'too heavy',
              tone: canTake && take > skip ? 'highlight' : 'default',
            },
          ],
        );
      }
    }

    const picked: string[] = [];
    const pathCells: [number, number][] = [];
    let rem = W;
    for (let i = n; i >= 1; i--) {
      pathCells.push([i, rem]);
      if (dp[i][rem] !== dp[i - 1][rem]) {
        const item = input.items[i - 1];
        picked.push(item.name);
        rem -= item.weight;
      }
    }
    pathCells.push([0, rem]);
    picked.reverse();

    snapshot(
      'Optimal pack found',
      `Maximum value is $${dp[n][W]} by packing ${picked.length > 0 ? picked.join(' + ') : 'nothing'}.`,
      7,
      [n, W],
      pathCells.slice(1),
      pathCells,
      [
        { label: 'Best Value', value: `$${dp[n][W]}`, tone: 'good' },
        { label: 'Picked', value: picked.join(', ') || 'none', tone: 'good' },
      ],
    );

    return { steps, output: { maxValue: dp[n][W], picked } };
  },
};
