import type {
  AnimationStep,
  GridCellState,
  ProblemDefinition,
} from '../../engine/types';

export interface UniquePathsInput {
  rows: number;
  cols: number;
  obstacles: [number, number][];
}

export type UniquePathsOutput = number;

export const uniquePathsGrid: ProblemDefinition<
  UniquePathsInput,
  UniquePathsOutput
> = {
  slug: 'unique-paths-grid',
  title: 'Unique Paths Obstacle Grid',
  hook: 'Count every rightward-or-downward route across a tiled courtyard while steering around stone pillars.',
  course: 'dynamic-programming',
  difficulty: 'medium',
  stageKind: 'grid',
  intuition:
    'Because every step goes only right or down, all valid routes into square (r, c) arrive either from the square directly above or the square directly to its left. Summing those two neighbor counts gives the exact path total for (r, c), while any stone pillar forces its square to zero.',
  timeComplexity: 'O(rows * cols)',
  spaceComplexity: 'O(rows * cols)',
  pseudocode: [
    'dp[0][0] = 0 if blocked[0][0] else 1',
    'for r = 0 to rows - 1:',
    '  for c = 0 to cols - 1:',
    '    if blocked[r][c]: dp[r][c] = 0',
    '    else: dp[r][c] = fromUp + fromLeft',
    'return dp[rows - 1][cols - 1]',
  ],
  presets: [
    {
      id: 'center-pillar',
      label: '3x4 Single Pillar',
      input: { rows: 3, cols: 4, obstacles: [[1, 1]] },
    },
    {
      id: 'twin-pillars',
      label: '4x4 Two Pillars',
      input: {
        rows: 4,
        cols: 4,
        obstacles: [
          [1, 2],
          [2, 1],
        ],
      },
    },
    {
      id: 'open-3x3',
      label: '3x3 Open Grid',
      input: { rows: 3, cols: 3, obstacles: [] },
    },
  ],
  generate(input) {
    const { rows, cols, obstacles } = input;
    const blocked = new Set(obstacles.map(([r, c]) => `${r},${c}`));
    const dp: number[][] = Array.from({ length: rows }, () =>
      Array<number>(cols).fill(0),
    );
    const filled: boolean[][] = Array.from({ length: rows }, () =>
      Array<boolean>(cols).fill(false),
    );

    const rowLabels = Array.from({ length: rows }, (_, r) => `r${r}`);
    const colLabels = Array.from({ length: cols }, (_, c) => `c${c}`);
    const steps: AnimationStep[] = [];

    const buildCells = (
      active?: [number, number],
      parents: [number, number][] = [],
      isFinal = false,
    ) => {
      const parentSet = new Set(parents.map(([r, c]) => `${r},${c}`));
      return dp.map((row, r) =>
        row.map((val, c) => {
          const key = `${r},${c}`;
          if (blocked.has(key)) {
            return { value: 'X', state: 'blocked' as GridCellState };
          }
          let state: GridCellState = filled[r][c] ? 'done' : 'idle';
          if (isFinal) {
            state = r === rows - 1 && c === cols - 1 ? 'active' : 'done';
          } else {
            if (parentSet.has(key)) state = 'parent';
            if (active && active[0] === r && active[1] === c) state = 'active';
          }
          return { value: filled[r][c] ? val : '·', state };
        }),
      );
    };

    steps.push({
      title: 'Lay out courtyard and stone pillars',
      caption: `Walk from top-left (0, 0) to bottom-right (${rows - 1}, ${cols - 1}) moving only right or down. Marked X squares block all routes.`,
      codeLine: 1,
      scene: {
        kind: 'grid',
        rowLabels,
        colLabels,
        cells: buildCells(),
        aux: [
          { label: 'Grid', value: `${rows} x ${cols}` },
          { label: 'Pillars', value: String(obstacles.length) },
        ],
      },
    });

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${r},${c}`;
        filled[r][c] = true;

        if (blocked.has(key)) {
          dp[r][c] = 0;
          steps.push({
            title: `Pillar blocks (${r}, ${c}) -> 0`,
            caption: `Square (${r}, ${c}) holds a pillar, so zero routes can stand on or leave from this tile.`,
            codeLine: 4,
            scene: {
              kind: 'grid',
              rowLabels,
              colLabels,
              cells: buildCells([r, c]),
              aux: [
                { label: 'Cell', value: `(${r}, ${c})` },
                { label: 'Routes', value: '0 (blocked)' },
              ],
            },
          });
          continue;
        }

        if (r === 0 && c === 0) {
          dp[0][0] = 1;
          steps.push({
            title: 'Seed start square (0, 0) = 1',
            caption: 'There is exactly 1 way to stand at the starting corner before taking any step.',
            codeLine: 1,
            scene: {
              kind: 'grid',
              rowLabels,
              colLabels,
              cells: buildCells([0, 0]),
              aux: [
                { label: 'Cell', value: '(0, 0)', tone: 'highlight' },
                { label: 'Routes', value: '1', tone: 'good' },
              ],
            },
          });
          continue;
        }

        const upVal = r > 0 ? dp[r - 1][c] : 0;
        const leftVal = c > 0 ? dp[r][c - 1] : 0;
        const parents: [number, number][] = [];
        if (r > 0 && !blocked.has(`${r - 1},${c}`)) parents.push([r - 1, c]);
        if (c > 0 && !blocked.has(`${r},${c - 1}`)) parents.push([r, c - 1]);

        dp[r][c] = upVal + leftVal;

        steps.push({
          title: `Fill (${r}, ${c}): ${upVal} + ${leftVal} = ${dp[r][c]}`,
          caption:
            r === 0
              ? `Top edge can only arrive from the left (${leftVal}), giving ${dp[r][c]} route(s).`
              : c === 0
                ? `Left edge can only arrive from above (${upVal}), giving ${dp[r][c]} route(s).`
                : `Routes arrive from above (${upVal}) or left (${leftVal}). Adding them gives ${dp[r][c]} unique path(s) to (${r}, ${c}).`,
          codeLine: 5,
          scene: {
            kind: 'grid',
            rowLabels,
            colLabels,
            cells: buildCells([r, c], parents),
            aux: [
              { label: 'From Up', value: String(upVal) },
              { label: 'From Left', value: String(leftVal) },
              { label: `dp[${r}][${c}]`, value: String(dp[r][c]), tone: 'highlight' },
            ],
          },
        });
      }
    }

    const answer = dp[rows - 1][cols - 1];

    steps.push({
      title: `Goal reached: ${answer} unique path${answer === 1 ? '' : 's'}`,
      caption: `Every square was computed from its two predecessors. The bottom-right corner holds ${answer} valid route${answer === 1 ? '' : 's'}.`,
      codeLine: 6,
      scene: {
        kind: 'grid',
        rowLabels,
        colLabels,
        cells: buildCells(undefined, [], true),
        aux: [
          { label: 'Total Paths', value: String(answer), tone: 'good' },
          { label: 'Goal', value: `(${rows - 1}, ${cols - 1})` },
        ],
      },
    });

    return { steps, output: answer };
  },
};
