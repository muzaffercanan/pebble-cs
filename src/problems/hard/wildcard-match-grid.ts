import type { AnimationStep, AuxItem, GridCellState, ProblemDefinition } from '../../engine/types';

export interface WildcardMatchInput {
  text: string;
  pattern: string;
}

export interface WildcardMatchOutput {
  matched: boolean;
  trueCells: number;
  path: [number, number][];
}

const PSEUDOCODE = [
  'dp[0][0] = true; for c: if pat[c-1] == "*": dp[0][c] = dp[0][c-1]',
  'for r = 1 to len(text):',
  '  for c = 1 to len(pat):',
  '    if pat[c-1] == text[r-1] or pat[c-1] == "?": dp[r][c] = dp[r-1][c-1]',
  '    elif pat[c-1] == "*": dp[r][c] = dp[r][c-1] || dp[r-1][c]',
  '    else: dp[r][c] = false',
  'return dp[m][n]',
];

export const wildcardMatchGrid: ProblemDefinition<WildcardMatchInput, WildcardMatchOutput> = {
  slug: 'wildcard-match-grid',
  title: 'Wildcard Pattern Matching DP',
  hook: 'Track every possible "*" split at once across a 2D table so "?" and "*" wildcards resolve without exponential backtracking.',
  course: 'dynamic-programming',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'A lone "*" wildcard can swallow zero characters or a whole run of letters, which causes naive recursion to retry branch after branch. Instead, let dp[r][c] record whether the first r letters of text match the first c tokens of pattern: literal matches and "?" pull diagonally from (r - 1, c - 1), while "*" checks two neighbors—left (skip "*" as empty) or above (let "*" absorb one more letter).',
  timeComplexity: 'O(m * n)',
  spaceComplexity: 'O(m * n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'star-absorb-qmark',
      label: '"axby" vs "a*b?" (Match)',
      input: { text: 'axby', pattern: 'a*b?' },
    },
    {
      id: 'greedy-trap-miss',
      label: '"acdcb" vs "a*c?b" (Trap Miss)',
      input: { text: 'acdcb', pattern: 'a*c?b' },
    },
    {
      id: 'zero-width-star',
      label: '"cab" vs "*c*a?" (Empty Stars)',
      input: { text: 'cab', pattern: '*c*a?' },
    },
  ],
  generate(input) {
    const { text, pattern } = input;
    const m = text.length;
    const n = pattern.length;

    const dp: boolean[][] = Array.from({ length: m + 1 }, () => Array<boolean>(n + 1).fill(false));
    const filled: boolean[][] = Array.from({ length: m + 1 }, (_, r) =>
      Array.from({ length: n + 1 }, (__, c) => r === 0 || c === 0),
    );
    dp[0][0] = true;
    for (let c = 1; c <= n; c += 1) {
      if (pattern[c - 1] === '*') dp[0][c] = dp[0][c - 1];
    }

    const rowLabels = ['∅', ...text.split('')];
    const colLabels = ['∅', ...pattern.split('')];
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
        scene: { kind: 'grid', rowLabels, colLabels, cells, aux },
      });
    };

    pushStep(
      'Seed empty-string borders',
      'Empty text matches empty pattern (T at 0,0) and any leading "*" tokens along row 0; non-empty text cannot match an empty pattern (F in col 0).',
      1,
      [],
      [],
      [{ label: 'Text', value: `"${text}"` }, { label: 'Pattern', value: `"${pattern}"` }],
    );

    for (let r = 1; r <= m; r += 1) {
      for (let c = 1; c <= n; c += 1) {
        const tChar = text[r - 1];
        const pChar = pattern[c - 1];
        filled[r][c] = true;

        if (pChar === tChar || pChar === '?') {
          const diag = dp[r - 1][c - 1];
          dp[r][c] = diag;
          const why = pChar === '?' ? `'?' matches '${tChar}'` : `'${tChar}' == '${pChar}'`;
          pushStep(
            `(${r}, ${c}) ${why} -> ${diag ? 'T' : 'F'}`,
            `${why}, so consume one character from each side and copy diagonal dp[${r - 1}][${c - 1}] = ${diag ? 'T' : 'F'}.`,
            4,
            [[r, c]],
            [[r - 1, c - 1]],
            [{ label: 'Token', value: `${tChar} vs ${pChar}`, tone: diag ? 'good' : 'default' }, { label: `dp[${r}][${c}]`, value: diag ? 'T' : 'F', tone: diag ? 'good' : 'highlight' }],
          );
        } else if (pChar === '*') {
          const skipStar = dp[r][c - 1];
          const absorbChar = dp[r - 1][c];
          const val = skipStar || absorbChar;
          dp[r][c] = val;
          const reason = absorbChar && skipStar
            ? `both left (skip "*") and above ("*" absorbs '${tChar}') are T`
            : absorbChar
              ? `above dp[${r - 1}][${c}] is T, so "*" absorbs '${tChar}'`
              : skipStar
                ? `left dp[${r}][${c - 1}] is T, so "*" matches zero chars`
                : 'neither left nor above is reachable';
          pushStep(
            `(${r}, ${c}) "*" wildcard -> ${val ? 'T' : 'F'}`,
            `Check empty-"*" left (${skipStar ? 'T' : 'F'}) OR absorb-'${tChar}' above (${absorbChar ? 'T' : 'F'}): ${reason}.`,
            5,
            [[r, c]],
            [[r, c - 1], [r - 1, c]],
            [{ label: 'Left (0 chars)', value: skipStar ? 'T' : 'F' }, { label: `Up (absorb '${tChar}')`, value: absorbChar ? 'T' : 'F' }, { label: `dp[${r}][${c}]`, value: val ? 'T' : 'F', tone: val ? 'good' : 'highlight' }],
          );
        } else {
          dp[r][c] = false;
          pushStep(
            `(${r}, ${c}) '${tChar}' != '${pChar}' -> F`,
            `Literal '${pChar}' cannot match '${tChar}', so prefix pair (${r}, ${c}) is impossible (F).`,
            6,
            [[r, c]],
            [],
            [{ label: 'Token', value: `${tChar} != ${pChar}` }, { label: `dp[${r}][${c}]`, value: 'F' }],
          );
        }
      }
    }

    const matched = dp[m][n];
    const path: [number, number][] = [];
    if (matched) {
      let r = m;
      let c = n;
      while (r > 0 || c > 0) {
        path.push([r, c]);
        if (r === 0) {
          c -= 1;
        } else if (c > 0 && pattern[c - 1] === '*') {
          if (dp[r - 1][c]) r -= 1;
          else c -= 1;
        } else {
          r -= 1;
          c -= 1;
        }
      }
      path.push([0, 0]);
      path.reverse();
    }

    const trueCells = dp.reduce((acc, row) => acc + row.filter(Boolean).length, 0);
    pushStep(
      matched ? `Match confirmed: "${text}" fits "${pattern}"` : `No match: "${text}" fails "${pattern}"`,
      matched
        ? `dp[${m}][${n}] is T. Tracing backward recovers a valid alignment path of ${path.length} cells.`
        : `dp[${m}][${n}] is F, proving no assignment of "?" and "*" can match the full string.`,
      7,
      matched ? path : [[m, n]],
      [],
      [{ label: 'Matched', value: String(matched), tone: matched ? 'good' : 'highlight' }, { label: 'T Cells', value: String(trueCells) }],
    );

    return { steps, output: { matched, trueCells, path } };
  },
};
