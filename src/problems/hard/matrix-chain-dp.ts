import {
  AnimationStep,
  AuxItem,
  GridCellState,
  ProblemDefinition,
} from '../../engine/types';

export interface MatrixChainInput {
  dims: number[];
}

export interface MatrixChainOutput {
  minOps: number;
  parenthesization: string;
}

function buildParens(split: number[][], i: number, j: number): string {
  if (i === j) return `M${i + 1}`;
  const k = split[i][j];
  return `(${buildParens(split, i, k)} x ${buildParens(split, k + 1, j)})`;
}

function buildGrid(
  n: number,
  dp: (number | null)[][],
  active?: [number, number],
  parents?: [number, number][],
): { value: string | number; state: GridCellState }[][] {
  const parentSet = new Set((parents ?? []).map(([r, c]) => `${r},${c}`));
  const cells: { value: string | number; state: GridCellState }[][] = [];
  for (let i = 0; i < n; i++) {
    const row: { value: string | number; state: GridCellState }[] = [];
    for (let j = 0; j < n; j++) {
      if (i > j) {
        row.push({ value: '-', state: 'blocked' });
      } else if (active && active[0] === i && active[1] === j) {
        row.push({ value: dp[i][j] ?? '?', state: 'active' });
      } else if (parentSet.has(`${i},${j}`)) {
        row.push({ value: dp[i][j] ?? 0, state: 'parent' });
      } else if (dp[i][j] !== null) {
        row.push({ value: dp[i][j]!, state: 'done' });
      } else {
        row.push({ value: '', state: 'idle' });
      }
    }
    cells.push(row);
  }
  return cells;
}

export const matrixChainDp: ProblemDefinition<MatrixChainInput, MatrixChainOutput> = {
  slug: 'matrix-chain-dp',
  title: 'Matrix Chain Multiplication DP',
  hook: 'Parenthesize a chain of matrices so scalar multiplications drop by an order of magnitude without changing the product.',
  course: 'dynamic-programming',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'Matrix multiplication is associative, so where you place the last outer split dramatically changes how big the intermediate matrices get. Imagine filling a diagonal table from short chains of length 1 up to the full chain: each cell [i..j] tests every split point k, reusing already-solved left and right subchains. By the time we reach the top-right corner, we have the exact minimum cost and optimal bracket tree.',
  timeComplexity: 'O(n^3)',
  spaceComplexity: 'O(n^2)',
  pseudocode: [
    'dp[i][i] = 0 for every single matrix',
    'for chain length L = 2 to n:',
    '  for each interval [i..j] of length L:',
    '    cost(k) = dp[i][k] + dp[k+1][j] + d[i]*d[k+1]*d[j+1]',
    '    dp[i][j] = min cost(k) over i <= k < j',
    'return dp[0][n - 1]',
  ],
  presets: [
    { id: 'classic-3', label: 'Classic 3-Matrix Chain', input: { dims: [10, 30, 5, 60] } },
    { id: 'chain-4', label: '4-Matrix Table', input: { dims: [40, 20, 30, 10, 30] } },
    { id: 'narrow-trap', label: 'Narrow Dimension Trap', input: { dims: [5, 100, 5, 100] } },
  ],
  generate(input) {
    const { dims } = input;
    const n = dims.length - 1;
    const labels = Array.from({ length: n }, (_, idx) => `M${idx + 1}`);
    const dimSummary = labels.map((lbl, idx) => `${lbl}(${dims[idx]}x${dims[idx + 1]})`).join(', ');

    const dp: (number | null)[][] = Array.from({ length: n }, () => Array<number | null>(n).fill(null));
    const split: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0));
    const steps: AnimationStep[] = [];

    for (let i = 0; i < n; i++) {
      dp[i][i] = 0;
    }

    steps.push({
      title: 'Initialize Diagonal Base Cases',
      caption: `Multiplying a single matrix costs 0 ops. Matrices: ${dimSummary}.`,
      codeLine: 1,
      scene: {
        kind: 'grid',
        rowLabels: labels,
        colLabels: labels,
        cells: buildGrid(n, dp),
        aux: [{ label: 'Chain Length', value: 'L = 1' }],
      },
    });

    for (let len = 2; len <= n; len++) {
      for (let i = 0; i <= n - len; i++) {
        const j = i + len - 1;
        let bestCost = Number.POSITIVE_INFINITY;
        let bestK = i;
        const candidates: string[] = [];

        for (let k = i; k < j; k++) {
          const left = dp[i][k] ?? 0;
          const right = dp[k + 1][j] ?? 0;
          const merge = dims[i] * dims[k + 1] * dims[j + 1];
          const total = left + right + merge;
          candidates.push(`k=${k + 1}: ${total}`);
          if (total < bestCost) {
            bestCost = total;
            bestK = k;
          }
        }

        dp[i][j] = bestCost;
        split[i][j] = bestK;

        const aux: AuxItem[] = [
          { label: 'Interval', value: `M${i + 1}..M${j + 1}`, tone: 'highlight' },
          { label: 'Best Split', value: `after M${bestK + 1}`, tone: 'good' },
          { label: 'Ops', value: String(bestCost) },
        ];

        steps.push({
          title: `Solve dp[M${i + 1}..M${j + 1}]`,
          caption: `Tested splits (${candidates.join(' | ')}). Best split after M${bestK + 1} gives ${bestCost} ops.`,
          codeLine: 5,
          scene: {
            kind: 'grid',
            rowLabels: labels,
            colLabels: labels,
            cells: buildGrid(n, dp, [i, j], [
              [i, bestK],
              [bestK + 1, j],
            ]),
            aux,
          },
        });
      }
    }

    const minOps = dp[0][n - 1] ?? 0;
    const parenthesization = buildParens(split, 0, n - 1);

    steps.push({
      title: 'Optimal Parenthesization Found',
      caption: `Minimum scalar multiplications is ${minOps} using grouping ${parenthesization}.`,
      codeLine: 6,
      scene: {
        kind: 'grid',
        rowLabels: labels,
        colLabels: labels,
        cells: buildGrid(n, dp, [0, n - 1]),
        aux: [
          { label: 'Min Ops', value: String(minOps), tone: 'good' },
          { label: 'Grouping', value: parenthesization, tone: 'good' },
        ],
      },
    });

    return {
      steps,
      output: { minOps, parenthesization },
    };
  },
};
