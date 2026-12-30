import type { AnimationStep, AuxItem, GridCellState, ProblemDefinition } from '../../engine/types';

export interface BurstBalloonsInput {
  balloons: number[];
}

export interface BurstBalloonsOutput {
  maxCoins: number;
  burstOrder: number[];
  table: number[][];
}

const PSEUDOCODE = [
  'val(idx) = (idx < 0 || idx >= n) ? 1 : balloons[idx]',
  'for len = 1 to n:',
  '  for i = 0 to n - len;  j = i + len - 1:',
  '    for k = i to j:  // k bursts LAST inside [i..j]',
  '      coins = dp[i][k-1] + val(i-1)*balloons[k]*val(j+1) + dp[k+1][j]',
  '      if coins > dp[i][j]: dp[i][j] = coins; lastPick[i][j] = k',
  'reconstruct burst order from lastPick[0][n - 1]',
];

function buildGrid(
  n: number,
  dp: (number | null)[][],
  active?: [number, number],
  parents: [number, number][] = [],
): { value: string | number; state: GridCellState }[][] {
  const parentSet = new Set(parents.map(([r, c]) => `${r},${c}`));
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => {
      if (i > j) return { value: '-', state: 'blocked' };
      const key = `${i},${j}`;
      if (active && active[0] === i && active[1] === j) return { value: dp[i][j] ?? '', state: 'active' };
      if (parentSet.has(key)) return { value: dp[i][j] ?? 0, state: 'parent' };
      if (dp[i][j] !== null) return { value: dp[i][j]!, state: 'done' };
      return { value: '', state: 'idle' };
    }),
  );
}

export const burstBalloonsDp: ProblemDefinition<BurstBalloonsInput, BurstBalloonsOutput> = {
  slug: 'burst-balloons-dp',
  title: 'Burst Balloons Interval DP',
  hook: 'Pick which balloon bursts last in each range so its final left and right neighbors stay pinned to fixed walls.',
  course: 'dynamic-programming',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'Picking which balloon to burst first couples the left and right halves because its neighbors suddenly touch each other. Flip the choice: pick which balloon k bursts LAST inside [i..j]. Because k survives until both [i..k-1] and [k+1..j] are empty, its outer neighbors are guaranteed to be balloons[i-1] and balloons[j+1], decoupling the left and right subproblems.',
  timeComplexity: 'O(n^3)',
  spaceComplexity: 'O(n^2)',
  pseudocode: PSEUDOCODE,
  presets: [
    { id: 'classic-four', label: 'Classic 4 Balloons ([3, 1, 5, 8])', input: { balloons: [3, 1, 5, 8] } },
    { id: 'center-peak-last', label: 'Center Peak Last ([1, 9, 2])', input: { balloons: [1, 9, 2] } },
    { id: 'left-anchor-last', label: 'Left Anchor Last ([4, 2, 5, 3])', input: { balloons: [4, 2, 5, 3] } },
  ],
  generate(input) {
    const balloons = input.balloons;
    const n = balloons.length;
    const labels = balloons.map((v, idx) => `${idx}:${v}`);
    const valAt = (idx: number) => (idx < 0 || idx >= n ? 1 : balloons[idx]);
    const dp: (number | null)[][] = Array.from({ length: n }, () => Array<number | null>(n).fill(null));
    const lastPick: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0));
    const steps: AnimationStep[] = [];

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      cells: { value: string | number; state: GridCellState }[][],
      extraAux: AuxItem[],
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'grid',
          rowLabels: labels,
          colLabels: labels,
          cells,
          aux: [{ label: 'Balloons', value: `[1 | ${balloons.join(', ')} | 1]` }, ...extraAux],
        },
      });
    };

    pushStep(
      'Pad Boundaries with Virtual 1s',
      `Surround [${balloons.join(', ')}] with virtual wall 1s on both sides. Upper-triangle cell dp[i][j] holds the best coins from clearing range [i..j].`,
      1,
      buildGrid(n, dp),
      [{ label: 'Span Length', value: 'L = 1..n' }],
    );

    for (let len = 1; len <= n; len++) {
      for (let i = 0; i <= n - len; i++) {
        const j = i + len - 1;
        const leftWall = valAt(i - 1);
        const rightWall = valAt(j + 1);
        let bestCoins = -1;
        let bestK = i;
        const options: string[] = [];

        for (let k = i; k <= j; k++) {
          const leftCoins = k > i ? dp[i][k - 1]! : 0;
          const rightCoins = k < j ? dp[k + 1][j]! : 0;
          const coins = leftCoins + leftWall * balloons[k] * rightWall + rightCoins;
          options.push(`k=${k}(${balloons[k]}):${coins}`);
          if (coins > bestCoins) {
            bestCoins = coins;
            bestK = k;
          }
        }

        dp[i][j] = bestCoins;
        lastPick[i][j] = bestK;

        const parents: [number, number][] = [];
        if (bestK > i) parents.push([i, bestK - 1]);
        if (bestK < j) parents.push([bestK + 1, j]);
        const leftBest = bestK > i ? dp[i][bestK - 1]! : 0;
        const rightBest = bestK < j ? dp[bestK + 1][j]! : 0;
        const lastPop = leftWall * balloons[bestK] * rightWall;

        pushStep(
          `dp[${i}][${j}] = ${bestCoins} (Last: #${bestK} val ${balloons[bestK]})`,
          len === 1
            ? `Only balloon #${bestK} (${balloons[bestK]}) is inside [${i}..${j}]; popping it between walls ${leftWall} and ${rightWall} scores ${leftWall}*${balloons[bestK]}*${rightWall} = ${bestCoins}.`
            : `Tested [${options.join(' | ')}]. Saving #${bestK} (${balloons[bestK]}) for last pins its walls to ${leftWall} and ${rightWall}, yielding ${leftBest} + ${lastPop} + ${rightBest} = ${bestCoins}.`,
          6,
          buildGrid(n, dp, [i, j], parents),
          [
            { label: 'Range', value: `[${i}..${j}] (L=${len})`, tone: 'highlight' },
            { label: 'Walls', value: `${leftWall} .. ${rightWall}` },
            { label: `dp[${i}][${j}]`, value: String(bestCoins), tone: 'good' },
          ],
        );
      }
    }

    const burstOrder: number[] = [];
    const optimalCells = new Set<string>();
    const collectOrder = (i: number, j: number) => {
      if (i > j) return;
      optimalCells.add(`${i},${j}`);
      const k = lastPick[i][j];
      collectOrder(i, k - 1);
      collectOrder(k + 1, j);
      burstOrder.push(balloons[k]);
    };
    collectOrder(0, n - 1);

    const maxCoins = dp[0][n - 1] ?? 0;
    const numericTable = dp.map((row) => row.map((v) => v ?? 0));
    const finalCells: { value: string | number; state: GridCellState }[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (__, j) => {
        if (i > j) return { value: '-', state: 'blocked' };
        if (i === 0 && j === n - 1) return { value: maxCoins, state: 'active' };
        return { value: dp[i][j]!, state: optimalCells.has(`${i},${j}`) ? 'done' : 'idle' };
      }),
    );

    pushStep(
      `Optimal Burst Order: [${burstOrder.join(' -> ')}] (${maxCoins} Coins)`,
      `Unwinding lastPick[0][${n - 1}] pops inner ranges before their last-standing wall balloon, collecting ${maxCoins} coins total.`,
      7,
      finalCells,
      [
        { label: 'Max Coins', value: String(maxCoins), tone: 'good' },
        { label: 'Burst Order', value: burstOrder.join(' -> '), tone: 'good' },
      ],
    );

    return {
      steps,
      output: { maxCoins, burstOrder, table: numericTable },
    };
  },
};
