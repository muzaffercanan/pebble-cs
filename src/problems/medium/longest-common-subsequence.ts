import type {
  AnimationStep,
  AuxItem,
  GridCellState,
  ProblemDefinition,
} from '../../engine/types';

export interface LcsInput {
  a: string;
  b: string;
}

export interface LcsOutput {
  length: number;
  subsequence: string;
}

const PSEUDOCODE = [
  'dp[0][*] = 0; dp[*][0] = 0',
  'for i = 1..len(A):',
  '  for j = 1..len(B):',
  '    if A[i-1] == B[j-1]: dp[i][j] = dp[i-1][j-1] + 1',
  '    else: dp[i][j] = max(dp[i-1][j], dp[i][j-1])',
  'trace matches backward from dp[m][n]',
];

function buildCells(
  dp: number[][],
  filled: boolean[][],
  active?: [number, number],
  parents: [number, number][] = [],
  pathCells: [number, number][] = [],
): { value: string | number; state: GridCellState }[][] {
  const parentSet = new Set(parents.map(([r, c]) => `${r},${c}`));
  const pathSet = new Set(pathCells.map(([r, c]) => `${r},${c}`));
  const activeKey = active ? `${active[0]},${active[1]}` : '';

  return dp.map((row, r) =>
    row.map((val, c) => {
      const key = `${r},${c}`;
      let state: GridCellState = 'idle';
      if (pathSet.has(key)) state = 'done';
      else if (key === activeKey) state = 'active';
      else if (parentSet.has(key)) state = 'parent';
      else if (filled[r][c]) state = 'done';

      return {
        value: filled[r][c] ? val : '',
        state,
      };
    }),
  );
}

export const longestCommonSubsequence: ProblemDefinition<LcsInput, LcsOutput> = {
  slug: 'longest-common-subsequence',
  title: 'Longest Common Subsequence Grid',
  hook: 'Find the longest shared sequence of characters between two strings without requiring them to be adjacent.',
  course: 'dynamic-programming',
  difficulty: 'medium',
  stageKind: 'grid',
  intuition:
    'Picture lining up both words along the edges of a notebook grid where every cell stores the best score for two prefixes. Whenever a row letter matches a column letter, you step diagonally from the top-left neighbor and add one; otherwise, you carry forward the larger score from directly above or to the left.',
  timeComplexity: 'O(m * n)',
  spaceComplexity: 'O(m * n)',
  pseudocode: PSEUDOCODE,
  presets: [
    { id: 'dna', label: 'DNA strands (AGTC / GATC)', input: { a: 'AGTC', b: 'GATC' } },
    { id: 'shifted', label: 'Shifted letters (TAPE / STEP)', input: { a: 'TAPE', b: 'STEP' } },
    { id: 'disjoint', label: 'No overlap (CAT / DOG)', input: { a: 'CAT', b: 'DOG' } },
  ],
  generate(input) {
    const { a, b } = input;
    const m = a.length;
    const n = b.length;
    const rowLabels = ['-', ...a.split('')];
    const colLabels = ['-', ...b.split('')];

    const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    const filled: boolean[][] = Array.from({ length: m + 1 }, (_, r) =>
      Array.from({ length: n + 1 }, (_, c) => r === 0 || c === 0),
    );

    const steps: AnimationStep[] = [];

    const makeAux = (extra: AuxItem[] = []): AuxItem[] => [
      { label: 'String A', value: a },
      { label: 'String B', value: b },
      ...extra,
    ];

    steps.push({
      title: 'Initialize empty-prefix borders',
      caption: 'An empty prefix shares 0 characters with any string, so row 0 and column 0 start at 0.',
      codeLine: 1,
      scene: {
        kind: 'grid',
        rowLabels,
        colLabels,
        cells: buildCells(dp, filled),
        aux: makeAux([{ label: 'Best', value: '0' }]),
      },
    });

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const chA = a[i - 1];
        const chB = b[j - 1];
        const match = chA === chB;

        if (match) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
          filled[i][j] = true;
          steps.push({
            title: `Match '${chA}' at (${i}, ${j})`,
            caption: `A[${i - 1}] and B[${j - 1}] are both '${chA}', so add 1 to diagonal dp[${i - 1}][${j - 1}] = ${dp[i - 1][j - 1]} to get ${dp[i][j]}.`,
            codeLine: 4,
            scene: {
              kind: 'grid',
              rowLabels,
              colLabels,
              cells: buildCells(dp, filled, [i, j], [[i - 1, j - 1]]),
              aux: makeAux([
                { label: 'Compare', value: `${chA} == ${chB}`, tone: 'good' },
                { label: `dp[${i}][${j}]`, value: String(dp[i][j]), tone: 'highlight' },
              ]),
            },
          });
        } else {
          const up = dp[i - 1][j];
          const left = dp[i][j - 1];
          dp[i][j] = Math.max(up, left);
          filled[i][j] = true;
          steps.push({
            title: `Mismatch '${chA}' vs '${chB}' at (${i}, ${j})`,
            caption: `'${chA}' != '${chB}', so take max(up=${up}, left=${left}) = ${dp[i][j]}.`,
            codeLine: 5,
            scene: {
              kind: 'grid',
              rowLabels,
              colLabels,
              cells: buildCells(dp, filled, [i, j], [
                [i - 1, j],
                [i, j - 1],
              ]),
              aux: makeAux([
                { label: 'Compare', value: `${chA} != ${chB}` },
                { label: `dp[${i}][${j}]`, value: String(dp[i][j]) },
              ]),
            },
          });
        }
      }
    }

    const matchedChars: string[] = [];
    const pathCells: [number, number][] = [];
    let r = m;
    let c = n;
    while (r > 0 && c > 0) {
      if (a[r - 1] === b[c - 1]) {
        matchedChars.push(a[r - 1]);
        pathCells.push([r, c]);
        r--;
        c--;
      } else if (dp[r - 1][c] >= dp[r][c - 1]) {
        r--;
      } else {
        c--;
      }
    }
    matchedChars.reverse();
    const subsequence = matchedChars.join('');

    const finalCells: { value: string | number; state: GridCellState }[][] = dp.map(
      (row, ri) =>
        row.map((val, ci) => {
          const onPath = pathCells.some(([pr, pc]) => pr === ri && pc === ci);
          return {
            value: val,
            state: onPath ? 'active' : ri === m && ci === n ? 'done' : 'idle',
          };
        }),
    );

    steps.push({
      title: `LCS length is ${dp[m][n]}`,
      caption:
        dp[m][n] > 0
          ? `Tracing diagonal matches backward from dp[${m}][${n}] yields "${subsequence}" of length ${dp[m][n]}.`
          : `No characters match between "${a}" and "${b}", so the longest common subsequence is empty (length 0).`,
      codeLine: 6,
      scene: {
        kind: 'grid',
        rowLabels,
        colLabels,
        cells: finalCells,
        aux: makeAux([
          { label: 'LCS', value: subsequence || '(empty)', tone: 'good' },
          { label: 'Length', value: String(dp[m][n]), tone: 'highlight' },
        ]),
      },
    });

    return {
      steps,
      output: { length: dp[m][n], subsequence },
    };
  },
};
