import type { AnimationStep, GridCellState, ProblemDefinition } from '../../engine/types';

export interface EditDistanceInput {
  source: string;
  target: string;
}

export type EditDistanceOutput = number;

export const editDistanceGrid: ProblemDefinition<EditDistanceInput, EditDistanceOutput> = {
  slug: 'edit-distance-grid',
  title: 'Levenshtein Edit Distance',
  hook: 'Walk a 2D table of prefix pairs to find the fewest inserts, deletes, or swaps between two words.',
  course: 'dynamic-programming',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'Cell (r, c) holds the cheapest edit count to turn the first r letters of source into the first c letters of target. Matching letters copy the diagonal neighbor for free; mismatches pick the cheapest of top (delete), left (insert), or diagonal (replace) plus 1.',
  timeComplexity: 'O(m * n)',
  spaceComplexity: 'O(m * n)',
  pseudocode: [
    'init row 0 = 0..n and col 0 = 0..m',
    'for r = 1 to m:',
    '  for c = 1 to n:',
    '    if source[r-1] == target[c-1]: dp[r][c] = dp[r-1][c-1]',
    '    else: dp[r][c] = 1 + min(dp[r-1][c], dp[r][c-1], dp[r-1][c-1])',
    'return dp[m][n]',
  ],
  presets: [
    {
      id: 'cat-cut',
      label: 'cat -> cut',
      input: { source: 'cat', target: 'cut' },
    },
    {
      id: 'tea-eat',
      label: 'tea -> eat',
      input: { source: 'tea', target: 'eat' },
    },
    {
      id: 'plan-lamp',
      label: 'plan -> lamp',
      input: { source: 'plan', target: 'lamp' },
    },
  ],
  generate(input) {
    const { source, target } = input;
    const m = source.length;
    const n = target.length;

    const dp: (number | string)[][] = Array.from({ length: m + 1 }, () =>
      Array<number | string>(n + 1).fill('·'),
    );

    for (let r = 0; r <= m; r++) dp[r][0] = r;
    for (let c = 0; c <= n; c++) dp[0][c] = c;

    const rowLabels = ['∅', ...source.split('')];
    const colLabels = ['∅', ...target.split('')];

    const renderCells = (
      active: [number, number] | null,
      parent: [number, number] | null,
      isFinal = false,
    ) =>
      dp.map((row, r) =>
        row.map((value, c) => {
          let state: GridCellState = value === '·' ? 'idle' : 'done';
          if (isFinal) {
            state = r === m && c === n ? 'active' : 'done';
          } else {
            if (parent && parent[0] === r && parent[1] === c) state = 'parent';
            if (active && active[0] === r && active[1] === c) state = 'active';
          }
          return { value, state };
        }),
      );

    const steps: AnimationStep[] = [];

    steps.push({
      title: 'Fill empty-prefix borders',
      caption: `Turning "${source}" prefixes into ∅ costs r deletes along column 0; building "${target}" prefixes from ∅ costs c inserts along row 0.`,
      codeLine: 1,
      scene: {
        kind: 'grid',
        rowLabels,
        colLabels,
        cells: renderCells(null, null),
        aux: [
          { label: 'Source', value: `"${source}"`, tone: 'highlight' },
          { label: 'Target', value: `"${target}"`, tone: 'highlight' },
        ],
      },
    });

    for (let r = 1; r <= m; r++) {
      for (let c = 1; c <= n; c++) {
        const sChar = source[r - 1];
        const tChar = target[c - 1];
        const diag = dp[r - 1][c - 1] as number;
        const up = dp[r - 1][c] as number;
        const left = dp[r][c - 1] as number;

        if (sChar === tChar) {
          dp[r][c] = diag;
          steps.push({
            title: `Match '${sChar}' at (${r}, ${c}) -> ${diag}`,
            caption: `source[${r - 1}] and target[${c - 1}] are both '${sChar}'. No edit needed, so copy diagonal dp[${r - 1}][${c - 1}] = ${diag}.`,
            codeLine: 4,
            scene: {
              kind: 'grid',
              rowLabels,
              colLabels,
              cells: renderCells([r, c], [r - 1, c - 1]),
              aux: [
                { label: 'Compare', value: `'${sChar}' == '${tChar}'`, tone: 'good' },
                { label: 'Move', value: `copy diag (${diag})` },
              ],
            },
          });
        } else {
          const bestPrev = Math.min(diag, up, left);
          const cost = bestPrev + 1;
          dp[r][c] = cost;

          let parentPos: [number, number];
          let opLabel: string;
          if (bestPrev === diag) {
            parentPos = [r - 1, c - 1];
            opLabel = `replace '${sChar}' -> '${tChar}'`;
          } else if (bestPrev === up) {
            parentPos = [r - 1, c];
            opLabel = `delete '${sChar}'`;
          } else {
            parentPos = [r, c - 1];
            opLabel = `insert '${tChar}'`;
          }

          steps.push({
            title: `Edit (${r}, ${c}): ${opLabel} -> ${cost}`,
            caption: `'${sChar}' != '${tChar}'. Best neighbor is ${bestPrev} (diag ${diag}, up ${up}, left ${left}), so ${opLabel} sets dp[${r}][${c}] = ${cost}.`,
            codeLine: 5,
            scene: {
              kind: 'grid',
              rowLabels,
              colLabels,
              cells: renderCells([r, c], parentPos),
              aux: [
                { label: 'Compare', value: `'${sChar}' != '${tChar}'`, tone: 'highlight' },
                { label: 'Choice', value: `${opLabel} (+1 = ${cost})` },
              ],
            },
          });
        }
      }
    }

    const answer = dp[m][n] as number;

    steps.push({
      title: `Minimum edits: ${answer}`,
      caption: `Bottom-right cell dp[${m}][${n}] = ${answer} is the fewest single-character edits to transform "${source}" into "${target}".`,
      codeLine: 6,
      scene: {
        kind: 'grid',
        rowLabels,
        colLabels,
        cells: renderCells(null, null, true),
        aux: [
          { label: 'Words', value: `"${source}" -> "${target}"` },
          { label: 'Edit Distance', value: String(answer), tone: 'good' },
        ],
      },
    });

    return { steps, output: answer };
  },
};
