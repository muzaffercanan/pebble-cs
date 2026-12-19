import type { AnimationStep, AuxItem, GridCellState, ProblemDefinition } from '../../engine/types';

export interface MinPathSumInput {
  grid: number[][];
}

export interface MinPathSumOutput {
  minSum: number;
  path: [number, number][];
}

const PSEUDOCODE = [
  'dp[0][0] = grid[0][0]',
  'for r = 0 to rows - 1:',
  '  for c = 0 to cols - 1:',
  '    bestPrev = min(dp[r - 1][c], dp[r][c - 1])',
  '    dp[r][c] = bestPrev + grid[r][c]',
  'trace back from (rows - 1, cols - 1) to recover path',
];

export const minPathSumGrid: ProblemDefinition<MinPathSumInput, MinPathSumOutput> = {
  slug: 'min-path-sum-grid',
  title: 'Minimum Path Sum Grid',
  hook: 'Find the cheapest right-or-down path across a weighted toll grid without picking greedy dead ends.',
  course: 'dynamic-programming',
  difficulty: 'medium',
  stageKind: 'grid',
  intuition:
    'Because every step moves strictly right or down, you can only enter square (r, c) from directly above or directly left. Storing the cheapest running cost to reach each square turns an exponential maze of routes into one pass: add the current tile toll to whichever neighbor—up or left—holds the smaller running total.',
  timeComplexity: 'O(rows * cols)',
  spaceComplexity: 'O(rows * cols)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'greedy-detour',
      label: 'Greedy Trap (3x3)',
      input: {
        grid: [
          [1, 3, 1],
          [1, 5, 1],
          [4, 2, 1],
        ],
      },
    },
    {
      id: 'cheap-corridor',
      label: 'Expensive Spine Bypass (3x4)',
      input: {
        grid: [
          [2, 8, 9, 3],
          [1, 2, 1, 4],
          [7, 6, 1, 1],
        ],
      },
    },
    {
      id: 'zig-zag-ridge',
      label: 'Zig-Zag Ridge (4x3)',
      input: {
        grid: [
          [3, 1, 7],
          [5, 2, 6],
          [8, 1, 2],
          [9, 4, 1],
        ],
      },
    },
  ],
  generate(input) {
    const { grid } = input;
    const rows = grid.length;
    const cols = grid[0].length;
    const dp: number[][] = Array.from({ length: rows }, () => Array<number>(cols).fill(0));
    const filled: boolean[][] = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
    const rowLabels = Array.from({ length: rows }, (_, r) => `r${r}`);
    const colLabels = Array.from({ length: cols }, (_, c) => `c${c}`);
    const steps: AnimationStep[] = [];

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      activeSet: Set<string>,
      parentSet: Set<string>,
      aux: AuxItem[],
    ) => {
      const cells = dp.map((row, r) =>
        row.map((val, c) => {
          const key = `${r},${c}`;
          let state: GridCellState = filled[r][c] ? 'done' : 'idle';
          if (parentSet.has(key)) state = 'parent';
          if (activeSet.has(key)) state = 'active';
          return { value: filled[r][c] ? val : `+${grid[r][c]}`, state };
        }),
      );
      steps.push({
        title,
        caption,
        codeLine,
        scene: { kind: 'grid', rowLabels, colLabels, cells, aux },
      });
    };

    pushStep(
      'Inspect tile tolls from start to goal',
      `Walk from (0, 0) to (${rows - 1}, ${cols - 1}) moving only right or down. Unvisited cells show their +toll cost.`,
      1,
      new Set(),
      new Set(),
      [{ label: 'Grid', value: `${rows} x ${cols}` }, { label: 'Goal', value: `(${rows - 1}, ${cols - 1})` }],
    );

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const toll = grid[r][c];
        filled[r][c] = true;
        if (r === 0 && c === 0) {
          dp[0][0] = toll;
          pushStep(
            `Seed start (0, 0) = ${toll}`,
            `Starting on (0, 0) pays its own tile toll of ${toll} before any move is made.`,
            1,
            new Set(['0,0']),
            new Set(),
            [{ label: 'Tile Toll', value: `+${toll}` }, { label: 'dp[0][0]', value: String(toll), tone: 'good' }],
          );
          continue;
        }

        const parents = new Set<string>();
        if (r > 0) parents.add(`${r - 1},${c}`);
        if (c > 0) parents.add(`${r},${c - 1}`);

        let bestPrev: number;
        let caption: string;
        if (r === 0) {
          bestPrev = dp[0][c - 1];
          caption = `Top row can only enter from the left (${bestPrev}), so dp[0][${c}] = ${bestPrev} + ${toll} = ${bestPrev + toll}.`;
        } else if (c === 0) {
          bestPrev = dp[r - 1][0];
          caption = `Left edge can only enter from above (${bestPrev}), so dp[${r}][0] = ${bestPrev} + ${toll} = ${bestPrev + toll}.`;
        } else {
          const up = dp[r - 1][c];
          const left = dp[r][c - 1];
          bestPrev = Math.min(up, left);
          const cheaper = up <= left ? `above (${up})` : `left (${left})`;
          caption = `Compare above (${up}) vs left (${left}); coming from ${cheaper} is cheaper, so ${bestPrev} + ${toll} = ${bestPrev + toll}.`;
        }

        dp[r][c] = bestPrev + toll;
        pushStep(
          `Fill (${r}, ${c}): ${bestPrev} + ${toll} = ${dp[r][c]}`,
          caption,
          5,
          new Set([`${r},${c}`]),
          parents,
          [
            { label: 'Up', value: r > 0 ? String(dp[r - 1][c]) : '—' },
            { label: 'Left', value: c > 0 ? String(dp[r][c - 1]) : '—' },
            { label: 'Toll', value: `+${toll}` },
            { label: `dp[${r}][${c}]`, value: String(dp[r][c]), tone: 'highlight' },
          ],
        );
      }
    }

    const path: [number, number][] = [];
    let r = rows - 1;
    let c = cols - 1;
    while (r > 0 || c > 0) {
      path.push([r, c]);
      if (r === 0) c -= 1;
      else if (c === 0) r -= 1;
      else if (dp[r - 1][c] <= dp[r][c - 1]) r -= 1;
      else c -= 1;
    }
    path.push([0, 0]);
    path.reverse();

    const minSum = dp[rows - 1][cols - 1];
    const pathKeys = new Set(path.map(([pr, pc]) => `${pr},${pc}`));
    pushStep(
      `Cheapest path total: ${minSum}`,
      `Walk backward along the smaller predecessor at each step to highlight the optimal route (${path.map(([pr, pc]) => `(${pr},${pc})`).join(' -> ')}) totaling ${minSum}.`,
      6,
      pathKeys,
      new Set(),
      [
        { label: 'Min Sum', value: String(minSum), tone: 'good' },
        { label: 'Steps', value: String(path.length) },
      ],
    );

    return { steps, output: { minSum, path } };
  },
};
