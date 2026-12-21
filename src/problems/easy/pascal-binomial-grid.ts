import type { AnimationStep, AuxItem, GridCellState, ProblemDefinition } from '../../engine/types';

export interface PascalGridInput {
  n: number;
  k: number;
}

export interface PascalGridOutput {
  value: number;
  row: number[];
}

const PSEUDOCODE = [
  'allocate table C[0..n][0..k]',
  'for r = 0 to n:',
  '  for c = 0 to min(r, k):',
  '    if c == 0 or c == r: C[r][c] = 1',
  '    else: C[r][c] = C[r - 1][c - 1] + C[r - 1][c]',
  'return C[n][k]',
];

export const pascalBinomialGrid: ProblemDefinition<PascalGridInput, PascalGridOutput> = {
  slug: 'pascal-binomial-grid',
  title: "Pascal's Triangle DP Table",
  hook: 'Build binomial coefficients row by row by adding the two neighbors right above each entry.',
  course: 'dynamic-programming',
  difficulty: 'easy',
  stageKind: 'grid',
  intuition:
    'Choosing k items out of n splits cleanly on the newest item: either skip it and pick all k from the first n - 1 items (directly above), or include it and pick k - 1 from the first n - 1 items (up-left). Storing every subproblem in a table turns repeated recursion into simple upward-neighbor sums.',
  timeComplexity: 'O(n * k)',
  spaceComplexity: 'O(n * k)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'choose-5-2',
      label: 'C(5, 2) = 10',
      input: { n: 5, k: 2 },
    },
    {
      id: 'choose-6-3',
      label: 'C(6, 3) = 20',
      input: { n: 6, k: 3 },
    },
    {
      id: 'full-row-4',
      label: 'C(4, 4) = 1 (Full Row 4)',
      input: { n: 4, k: 4 },
    },
  ],
  generate(input) {
    const { n, k } = input;
    const cols = k + 1;
    const dp: number[][] = Array.from({ length: n + 1 }, () => Array<number>(cols).fill(0));
    const filled: boolean[][] = Array.from({ length: n + 1 }, () => Array<boolean>(cols).fill(false));
    const rowLabels = Array.from({ length: n + 1 }, (_, r) => `n=${r}`);
    const colLabels = Array.from({ length: cols }, (_, c) => `k=${c}`);
    const steps: AnimationStep[] = [];

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      active: [number, number][],
      parents: [number, number][],
      aux: AuxItem[],
    ) => {
      const activeSet = new Set(active.map(([r, c]) => `${r},${c}`));
      const parentSet = new Set(parents.map(([r, c]) => `${r},${c}`));
      const cells = dp.map((row, r) =>
        row.map((val, c) => {
          const key = `${r},${c}`;
          let state: GridCellState;
          if (c > r) {
            state = 'blocked';
          } else {
            state = filled[r][c] ? 'done' : 'idle';
            if (parentSet.has(key)) state = 'parent';
            if (activeSet.has(key)) state = 'active';
          }
          return {
            value: c > r ? '—' : filled[r][c] ? val : '·',
            state,
          };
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
          aux: [{ label: 'Target', value: `C(${n}, ${k})` }, ...aux],
        },
      });
    };

    pushStep(
      `Prepare (${n + 1} x ${cols}) Pascal table`,
      `Cells where k > n stay shaded because you cannot pick more items than exist; fill valid entries row by row.`,
      1,
      [],
      [],
      [{ label: 'Valid Cells', value: '·' }],
    );

    for (let r = 0; r <= n; r += 1) {
      const maxCol = Math.min(r, k);
      for (let c = 0; c <= maxCol; c += 1) {
        filled[r][c] = true;
        if (c === 0 || c === r) {
          dp[r][c] = 1;
          const why =
            r === 0
              ? 'only 1 way to choose 0 from 0 items'
              : c === 0
                ? `only 1 way to pick nothing from ${r} items`
                : `only 1 way to take all ${r} items`;
          pushStep(
            `Base edge C(${r}, ${c}) = 1`,
            `Boundary case (${c === 0 ? 'k = 0' : 'k = n'}): ${why}, so C[${r}][${c}] = 1.`,
            4,
            [[r, c]],
            [],
            [{ label: 'Rule', value: 'Edge = 1' }, { label: `C(${r},${c})`, value: '1', tone: 'good' }],
          );
        } else {
          const includeLast = dp[r - 1][c - 1];
          const skipLast = dp[r - 1][c];
          const sum = includeLast + skipLast;
          dp[r][c] = sum;
          pushStep(
            `C(${r}, ${c}) = ${includeLast} + ${skipLast} = ${sum}`,
            `Include item ${r} (${includeLast} ways from C(${r - 1},${c - 1})) plus skip item ${r} (${skipLast} ways from C(${r - 1},${c})) gives ${sum}.`,
            5,
            [[r, c]],
            [
              [r - 1, c - 1],
              [r - 1, c],
            ],
            [
              { label: 'Up-Left', value: String(includeLast) },
              { label: 'Above', value: String(skipLast) },
              { label: `C(${r},${c})`, value: String(sum), tone: 'highlight' },
            ],
          );
        }
      }
    }

    const value = k <= n ? dp[n][k] : 0;
    const row = dp[n].slice(0, cols);
    pushStep(
      `Result: C(${n}, ${k}) = ${value}`,
      `Bottom-right cell holds C(${n}, ${k}) = ${value}. Row ${n} prefix is [${row.join(', ')}].`,
      6,
      [[n, Math.min(k, n)]],
      [],
      [
        { label: `C(${n}, ${k})`, value: String(value), tone: 'good' },
        { label: `Row ${n}`, value: `[${row.join(', ')}]` },
      ],
    );

    return {
      steps,
      output: { value, row },
    };
  },
};
