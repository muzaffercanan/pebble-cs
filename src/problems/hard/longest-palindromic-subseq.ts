import type {
  AnimationStep,
  AuxItem,
  GridCellState,
  ProblemDefinition,
} from '../../engine/types';

export interface LpsInput {
  text: string;
}

export interface LpsOutput {
  length: number;
  palindrome: string;
  table: number[][];
}

const PSEUDOCODE = [
  'dp[i][i] = 1 for all 0 <= i < n',
  'for L = 2 to n:',
  '  for i = 0 to n - L;  j = i + L - 1:',
  '    if s[i] == s[j]: dp[i][j] = 2 + (L == 2 ? 0 : dp[i+1][j-1])',
  '    else: dp[i][j] = max(dp[i+1][j], dp[i][j-1])',
  'reconstruct palindrome from dp[0][n - 1]',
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
      if (active && active[0] === i && active[1] === j) {
        return { value: dp[i][j] ?? '', state: 'active' };
      }
      if (parentSet.has(`${i},${j}`)) {
        return { value: dp[i][j] ?? 0, state: 'parent' };
      }
      if (dp[i][j] !== null) {
        return { value: dp[i][j]!, state: 'done' };
      }
      return { value: '', state: 'idle' };
    }),
  );
}

export const longestPalindromicSubseq: ProblemDefinition<LpsInput, LpsOutput> = {
  slug: 'longest-palindromic-subseq',
  title: 'Longest Palindromic Subsequence',
  hook: 'Fill an interval table from short spans to full string so matching outer ends wrap the longest inner palindrome.',
  course: 'dynamic-programming',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'Every single letter is a palindrome of length 1 along the main diagonal. Working outward by substring length, compare the two ends of span [i..j]: when s[i] equals s[j], both ends join the palindrome and add 2 to the already-solved inner span [i+1..j-1]. When they differ, those two ends cannot pair together, so carry forward the larger score from dropping either the left end or the right end.',
  timeComplexity: 'O(n^2)',
  spaceComplexity: 'O(n^2)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'classic-bbbab',
      label: 'Repeated Match ("BBBAB")',
      input: { text: 'BBBAB' },
    },
    {
      id: 'adjacent-cbbd',
      label: 'Adjacent Pair Core ("CBBD")',
      input: { text: 'CBBD' },
    },
    {
      id: 'nested-agbdba',
      label: 'Nested Outer Match ("AGBDBA")',
      input: { text: 'AGBDBA' },
    },
  ],
  generate(input) {
    const s = input.text;
    const n = s.length;
    const labels = s.split('').map((ch, idx) => `${idx}:${ch}`);
    const dp: (number | null)[][] = Array.from({ length: n }, () =>
      Array<number | null>(n).fill(null),
    );
    const steps: AnimationStep[] = [];

    for (let i = 0; i < n; i++) {
      dp[i][i] = 1;
    }

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      cells: { value: string | number; state: GridCellState }[][],
      extraAux: AuxItem[] = [],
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
          aux: [{ label: 'String', value: s }, ...extraAux],
        },
      });
    };

    pushStep(
      'Seed Length-1 Diagonal Base Cases',
      `Every single character s[i..i] reads the same backward and forward, so set dp[i][i] = 1 across the main diagonal.`,
      1,
      buildGrid(n, dp),
      [{ label: 'Span Length', value: 'L = 1' }],
    );

    for (let len = 2; len <= n; len++) {
      for (let i = 0; i <= n - len; i++) {
        const j = i + len - 1;
        const leftCh = s[i];
        const rightCh = s[j];
        const span = s.slice(i, j + 1);

        if (leftCh === rightCh) {
          const inner = len === 2 ? 0 : dp[i + 1][j - 1]!;
          dp[i][j] = 2 + inner;
          const parents: [number, number][] = len === 2 ? [] : [[i + 1, j - 1]];
          pushStep(
            `Match '${leftCh}' on [${i}..${j}] (${span})`,
            len === 2
              ? `s[${i}] == s[${j}] == '${leftCh}' with no inner letters between them, so dp[${i}][${j}] = 2.`
              : `s[${i}] == s[${j}] == '${leftCh}', so wrap inner span [${i + 1}..${j - 1}] (dp=${inner}) to get 2 + ${inner} = ${dp[i][j]}.`,
            4,
            buildGrid(n, dp, [i, j], parents),
            [
              { label: 'Span', value: `${span} (L=${len})`, tone: 'highlight' },
              { label: `dp[${i}][${j}]`, value: String(dp[i][j]), tone: 'good' },
            ],
          );
        } else {
          const dropLeft = dp[i + 1][j]!;
          const dropRight = dp[i][j - 1]!;
          dp[i][j] = Math.max(dropLeft, dropRight);
          pushStep(
            `Mismatch '${leftCh}' != '${rightCh}' on [${i}..${j}]`,
            `Ends '${leftCh}' and '${rightCh}' cannot pair, so take max(drop left dp[${i + 1}][${j}]=${dropLeft}, drop right dp[${i}][${j - 1}]=${dropRight}) = ${dp[i][j]}.`,
            5,
            buildGrid(n, dp, [i, j], [
              [i + 1, j],
              [i, j - 1],
            ]),
            [
              { label: 'Span', value: `${span} (L=${len})` },
              { label: `dp[${i}][${j}]`, value: String(dp[i][j]) },
            ],
          );
        }
      }
    }

    const leftChars: string[] = [];
    const rightChars: string[] = [];
    const matchCells = new Set<string>();
    const skipCells = new Set<string>();

    let r = 0;
    let c = n - 1;
    while (r <= c) {
      if (r === c) {
        matchCells.add(`${r},${c}`);
        leftChars.push(s[r]);
        break;
      }
      if (s[r] === s[c]) {
        matchCells.add(`${r},${c}`);
        leftChars.push(s[r]);
        rightChars.push(s[c]);
        r += 1;
        c -= 1;
      } else {
        skipCells.add(`${r},${c}`);
        if (dp[r + 1][c]! >= dp[r][c - 1]!) r += 1;
        else c -= 1;
      }
    }

    const palindrome = leftChars.join('') + rightChars.reverse().join('');
    const bestLength = dp[0][n - 1] ?? 0;
    const numericTable = dp.map((row) => row.map((v) => v ?? 0));

    const finalCells: { value: string | number; state: GridCellState }[][] = Array.from(
      { length: n },
      (_, i) =>
        Array.from({ length: n }, (__, j) => {
          if (i > j) return { value: '-', state: 'blocked' };
          const key = `${i},${j}`;
          if (i === 0 && j === n - 1) return { value: dp[i][j]!, state: 'active' };
          if (matchCells.has(key)) return { value: dp[i][j]!, state: 'done' };
          if (skipCells.has(key)) return { value: dp[i][j]!, state: 'parent' };
          return { value: dp[i][j]!, state: 'idle' };
        }),
    );

    pushStep(
      `Longest Palindromic Subsequence: "${palindrome}" (${bestLength})`,
      `Tracing inward from dp[0][${n - 1}] = ${bestLength} collects matched pairs (mint) into palindrome "${palindrome}".`,
      6,
      finalCells,
      [
        { label: 'LPS', value: palindrome, tone: 'good' },
        { label: 'Length', value: String(bestLength), tone: 'good' },
      ],
    );

    return {
      steps,
      output: {
        length: bestLength,
        palindrome,
        table: numericTable,
      },
    };
  },
};
