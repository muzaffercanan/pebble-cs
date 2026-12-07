import type {
  AnimationStep,
  ArrayPointer,
  AuxItem,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

interface KmpInput {
  text: string;
  pattern: string;
}

interface KmpOutput {
  lps: number[];
  matches: number[];
}

function buildLps(pattern: string): number[] {
  const lps = new Array<number>(pattern.length).fill(0);
  let len = 0;
  let i = 1;
  while (i < pattern.length) {
    if (pattern[i] === pattern[len]) {
      len++;
      lps[i] = len;
      i++;
    } else if (len > 0) {
      len = lps[len - 1];
    } else {
      lps[i] = 0;
      i++;
    }
  }
  return lps;
}

export const kmpPrefixSearch: ProblemDefinition<KmpInput, KmpOutput> = {
  slug: 'kmp-prefix-search',
  title: 'KMP Pattern Matching',
  hook: 'Use a precomputed prefix-suffix table so a mismatch slides the pattern forward without backing up in the text.',
  course: 'theory',
  difficulty: 'hard',
  stageKind: 'array',
  intuition:
    'When a mismatch happens after several matching letters, you already know what text letters you just saw. The LPS table tells you the longest prefix of the pattern that matches the suffix of what already lined up. Jumping straight to that offset keeps the text cursor moving strictly forward.',
  timeComplexity: 'O(n + m)',
  spaceComplexity: 'O(m)',
  pseudocode: [
    'lps = buildPrefixTable(pattern); i = 0; j = 0',
    'while i < len(text):',
    '  if text[i] == pattern[j]:',
    '    i += 1; j += 1',
    '    if j == len(pattern): record match; j = lps[j - 1]',
    '  else if j > 0: j = lps[j - 1]',
    '  else: i += 1',
  ],
  presets: [
    {
      id: 'classic-fallback',
      label: 'Classic Prefix Fallback',
      input: { text: 'ABABDABABCAB', pattern: 'ABABC' },
    },
    {
      id: 'repeated-prefix',
      label: 'Repeated Prefix Run',
      input: { text: 'AAAAABAAAB', pattern: 'AAAB' },
    },
    {
      id: 'near-miss',
      label: 'Near-Miss No Match',
      input: { text: 'ABCABDABCE', pattern: 'ABCF' },
    },
  ],
  generate(input) {
    const { text, pattern } = input;
    const chars = text.split('');
    const lps = buildLps(pattern);
    const matches: number[] = [];
    const steps: AnimationStep[] = [];

    const makeAux = (j: number, done = false): AuxItem[] => [
      { label: 'Pattern', value: pattern },
      { label: 'LPS', value: `[${lps.join(',')}]` },
      { label: 'j', value: String(j), tone: 'highlight' },
      {
        label: 'Matches',
        value: matches.length ? matches.join(', ') : 'none',
        tone: done && matches.length > 0 ? 'good' : 'default',
      },
    ];

    steps.push({
      title: 'Precompute LPS table',
      caption: `Built prefix-suffix table [${lps.join(', ')}] for "${pattern}" so mismatches reuse matched prefixes.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: chars,
        states: chars.map(() => 'idle'),
        pointers: [{ index: 0, label: 'i', tone: 'sky' }],
        aux: makeAux(0),
      },
    });

    let i = 0;
    let j = 0;

    while (i < text.length) {
      if (text[i] === pattern[j]) {
        const matchStart = i - j;
        const nextJ = j + 1;
        const fullMatch = nextJ === pattern.length;

        const states: TileState[] = chars.map((_, idx) => {
          if (idx >= matchStart && idx <= i) return fullMatch ? 'found' : 'active';
          return 'idle';
        });

        const pointers: ArrayPointer[] = [
          { index: matchStart, label: 'pat', tone: 'mint' },
          { index: i, label: `i (${pattern[j]})`, tone: 'sky' },
        ];

        if (fullMatch) {
          matches.push(matchStart);
          const fallback = lps[nextJ - 1];
          steps.push({
            title: `Match at index ${matchStart}`,
            caption: `text[${i}] == '${pattern[j]}' completes "${pattern}" at index ${matchStart}. Set j = lps[${nextJ - 1}] = ${fallback}.`,
            codeLine: 5,
            scene: { kind: 'array', values: chars, states, pointers, aux: makeAux(fallback) },
          });
          i++;
          j = fallback;
        } else {
          steps.push({
            title: `Match '${text[i]}' (j=${nextJ})`,
            caption: `text[${i}] matches pattern[${j}] ('${pattern[j]}'). Advance both cursors to i=${i + 1}, j=${nextJ}.`,
            codeLine: 4,
            scene: { kind: 'array', values: chars, states, pointers, aux: makeAux(nextJ) },
          });
          i++;
          j = nextJ;
        }
      } else if (j > 0) {
        const prevStart = i - j;
        const fallback = lps[j - 1];
        const states: TileState[] = chars.map((_, idx) => {
          if (idx === i) return 'rejected';
          if (idx >= prevStart && idx < i) return 'compare';
          return 'idle';
        });
        steps.push({
          title: `Mismatch: fallback j=${j}→${fallback}`,
          caption: `text[${i}] ('${text[i]}') != pattern[${j}] ('${pattern[j]}'). Keep i=${i} fixed and slide j to lps[${j - 1}] = ${fallback}.`,
          codeLine: 6,
          scene: {
            kind: 'array',
            values: chars,
            states,
            pointers: [
              { index: prevStart, label: 'pat', tone: 'peach' },
              { index: i, label: 'i', tone: 'sky' },
            ],
            aux: makeAux(fallback),
          },
        });
        j = fallback;
      } else {
        const states: TileState[] = chars.map((_, idx) => (idx === i ? 'rejected' : 'idle'));
        steps.push({
          title: `Mismatch at i=${i} (j=0)`,
          caption: `text[${i}] ('${text[i]}') != pattern[0] ('${pattern[0]}') with j=0, so advance text cursor to i=${i + 1}.`,
          codeLine: 7,
          scene: {
            kind: 'array',
            values: chars,
            states,
            pointers: [{ index: i, label: 'i', tone: 'sky' }],
            aux: makeAux(0),
          },
        });
        i++;
      }
    }

    const matchedIndices = new Set<number>();
    for (const start of matches) {
      for (let k = 0; k < pattern.length; k++) matchedIndices.add(start + k);
    }
    steps.push({
      title: matches.length > 0 ? `Found ${matches.length} match(es)` : 'No matches found',
      caption:
        matches.length > 0
          ? `Finished scanning "${text}" without backtracking i; matches start at [${matches.join(', ')}].`
          : `Finished scanning "${text}" in a single forward pass; "${pattern}" does not occur.`,
      codeLine: 2,
      scene: {
        kind: 'array',
        values: chars,
        states: chars.map((_, idx) => (matchedIndices.has(idx) ? 'found' : 'muted')),
        aux: makeAux(j, true),
      },
    });

    return { steps, output: { lps, matches } };
  },
};
