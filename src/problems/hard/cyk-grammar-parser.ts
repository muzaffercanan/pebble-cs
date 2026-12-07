import type {
  AnimationStep,
  AuxItem,
  GridCellState,
  ProblemDefinition,
} from '../../engine/types';

export interface CykRule {
  lhs: string;
  rhs: [string] | [string, string];
}

export interface CykInput {
  word: string;
  startSymbol: string;
  rules: CykRule[];
}

export interface CykOutput {
  accepted: boolean;
  rootSet: string[];
}

function formatSet(set: Set<string>, computed: boolean): string {
  if (!computed) return '·';
  if (set.size === 0) return '∅';
  return [...set].sort().join(',');
}

function buildScene(
  word: string,
  table: Set<string>[][],
  computed: boolean[][],
  activeCell: [number, number] | null,
  parentCells: [number, number][],
  aux: AuxItem[],
  finalResult?: boolean,
) {
  const n = word.length;
  const labels = word.split('').map((ch, idx) => `${idx}:${ch}`);
  const parentSet = new Set(parentCells.map(([r, c]) => `${r},${c}`));

  const cells = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      if (i > j) {
        return { value: '', state: 'blocked' as GridCellState };
      }

      const value = formatSet(table[i][j], computed[i][j]);
      let state: GridCellState = 'idle';

      if (finalResult !== undefined && i === 0 && j === n - 1) {
        state = finalResult ? 'done' : 'blocked';
      } else if (activeCell && activeCell[0] === i && activeCell[1] === j) {
        state = 'active';
      } else if (parentSet.has(`${i},${j}`)) {
        state = 'parent';
      } else if (computed[i][j] && table[i][j].size > 0) {
        state = 'done';
      }

      return { value, state };
    }),
  );

  return { kind: 'grid' as const, rowLabels: labels, colLabels: labels, cells, aux };
}

export const cykGrammarParser: ProblemDefinition<CykInput, CykOutput> = {
  slug: 'cyk-grammar-parser',
  title: 'CYK Context-Free Grammar Table',
  hook: 'Decide if a string belongs to a Chomsky Normal Form grammar by filling a triangular DP table bottom-up.',
  course: 'theory',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'In Chomsky Normal Form, every rule produces either one letter or two nonterminals. Start on the diagonal by finding which variables generate each single character, then combine adjacent spans of length 2, 3, up to the whole word. If the start symbol lands in the top-right corner, a valid parse tree exists.',
  timeComplexity: 'O(n³ · |G|)',
  spaceComplexity: 'O(n² · |V|)',
  pseudocode: [
    'for i = 0..n-1: table[i][i] = { A | A -> word[i] }',
    'for len = 2..n:',
    '  for i = 0..n-len, j = i + len - 1:',
    '    for split k = i..j-1:',
    '      for B in table[i][k], C in table[k+1][j]:',
    '        add all A with A -> B C to table[i][j]',
    'return startSymbol in table[0][n-1]',
  ],
  presets: [
    {
      id: 'balanced-aabb',
      label: 'Balanced a^n b^n ("aabb")',
      input: {
        word: 'aabb',
        startSymbol: 'S',
        rules: [
          { lhs: 'S', rhs: ['A', 'B'] },
          { lhs: 'S', rhs: ['A', 'X'] },
          { lhs: 'X', rhs: ['S', 'B'] },
          { lhs: 'A', rhs: ['a'] },
          { lhs: 'B', rhs: ['b'] },
        ],
      },
    },
    {
      id: 'rejected-abab',
      label: 'Rejected String ("abab")',
      input: {
        word: 'abab',
        startSymbol: 'S',
        rules: [
          { lhs: 'S', rhs: ['A', 'B'] },
          { lhs: 'S', rhs: ['A', 'X'] },
          { lhs: 'X', rhs: ['S', 'B'] },
          { lhs: 'A', rhs: ['a'] },
          { lhs: 'B', rhs: ['b'] },
        ],
      },
    },
    {
      id: 'multi-symbol-cnf',
      label: 'Ambiguous CNF ("abaa")',
      input: {
        word: 'abaa',
        startSymbol: 'S',
        rules: [
          { lhs: 'S', rhs: ['A', 'B'] },
          { lhs: 'S', rhs: ['B', 'C'] },
          { lhs: 'A', rhs: ['B', 'A'] },
          { lhs: 'A', rhs: ['a'] },
          { lhs: 'B', rhs: ['C', 'C'] },
          { lhs: 'B', rhs: ['b'] },
          { lhs: 'C', rhs: ['A', 'B'] },
          { lhs: 'C', rhs: ['a'] },
        ],
      },
    },
  ],
  generate(input) {
    const steps: AnimationStep[] = [];
    const n = input.word.length;
    const table: Set<string>[][] = Array.from({ length: n }, () =>
      Array.from({ length: n }, () => new Set<string>()),
    );
    const computed: boolean[][] = Array.from({ length: n }, () =>
      Array.from({ length: n }, () => false),
    );

    const terminalMap = new Map<string, string[]>();
    const binaryMap = new Map<string, string[]>();
    for (const rule of input.rules) {
      if (rule.rhs.length === 1) {
        const list = terminalMap.get(rule.rhs[0]) ?? [];
        list.push(rule.lhs);
        terminalMap.set(rule.rhs[0], list);
      } else {
        const key = `${rule.rhs[0]} ${rule.rhs[1]}`;
        const list = binaryMap.get(key) ?? [];
        list.push(rule.lhs);
        binaryMap.set(key, list);
      }
    }

    for (let i = 0; i < n; i++) {
      const ch = input.word[i];
      for (const lhs of terminalMap.get(ch) ?? []) {
        table[i][i].add(lhs);
      }
      computed[i][i] = true;
    }

    steps.push({
      title: 'Fill Length-1 Diagonal',
      caption: `Match each single character of "${input.word}" against terminal rules A -> a.`,
      codeLine: 1,
      scene: buildScene(input.word, table, computed, null, [], [
        { label: 'Word', value: input.word },
        { label: 'Start', value: input.startSymbol },
        { label: 'Span Len', value: '1', tone: 'highlight' },
      ]),
    });

    for (let len = 2; len <= n; len++) {
      for (let i = 0; i <= n - len; i++) {
        const j = i + len - 1;
        const sub = input.word.slice(i, j + 1);
        const matches: string[] = [];
        let lastSplit: [number, number][] = [];

        for (let k = i; k < j; k++) {
          const left = table[i][k];
          const right = table[k + 1][j];
          let splitMatched = false;

          for (const b of left) {
            for (const c of right) {
              for (const lhs of binaryMap.get(`${b} ${c}`) ?? []) {
                table[i][j].add(lhs);
                matches.push(`${lhs}->${b}${c}`);
                splitMatched = true;
              }
            }
          }
          if (splitMatched) {
            lastSplit = [
              [i, k],
              [k + 1, j],
            ];
          }
        }

        computed[i][j] = true;
        const uniqueMatches = [...new Set(matches)];
        const resultStr = formatSet(table[i][j], true);

        steps.push({
          title: `Cell (${i},${j}) for "${sub}"`,
          caption:
            uniqueMatches.length > 0
              ? `Combining splits of "${sub}" matched ${uniqueMatches.join(', ')} -> {${resultStr}}.`
              : `No split of "${sub}" matched any binary rule, leaving cell (${i},${j}) empty.`,
          codeLine: uniqueMatches.length > 0 ? 6 : 4,
          scene: buildScene(input.word, table, computed, [i, j], lastSplit, [
            { label: 'Word', value: input.word },
            { label: 'Substring', value: `"${sub}" [${i}..${j}]`, tone: 'highlight' },
            { label: 'Span Len', value: `${len}` },
          ]),
        });
      }
    }

    const rootSet = [...table[0][n - 1]].sort();
    const accepted = table[0][n - 1].has(input.startSymbol);

    steps.push({
      title: accepted ? 'String Accepted' : 'String Rejected',
      caption: accepted
        ? `Start symbol ${input.startSymbol} appears in top-right cell (0,${n - 1}) = {${rootSet.join(',')}}.`
        : `Start symbol ${input.startSymbol} is absent from top-right cell (0,${n - 1}) = {${formatSet(table[0][n - 1], true)}}.`,
      codeLine: 7,
      scene: buildScene(
        input.word,
        table,
        computed,
        [0, n - 1],
        [],
        [
          { label: 'Word', value: input.word },
          { label: 'Root Cell', value: `{${formatSet(table[0][n - 1], true)}}` },
          { label: 'Result', value: accepted ? 'Accepted' : 'Rejected', tone: accepted ? 'good' : 'highlight' },
        ],
        accepted,
      ),
    });

    return { steps, output: { accepted, rootSet } };
  },
};
