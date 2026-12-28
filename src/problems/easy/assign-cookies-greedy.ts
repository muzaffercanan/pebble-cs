import type {
  AnimationStep,
  ArrayPointer,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface AssignCookiesInput {
  greed: number[];
  cookies: number[];
}

export interface CookieMatch {
  greed: number;
  cookie: number;
}

export interface AssignCookiesOutput {
  satisfied: number;
  pairs: CookieMatch[];
  wastedCookies: number[];
  unmetChildren: number[];
}

const PSEUDOCODE = [
  'sort(greed); sort(cookies)',
  'i = 0; j = 0; pairs = []',
  'while i < len(greed) and j < len(cookies):',
  '  if cookies[j] >= greed[i]:',
  '    pairs.push((greed[i], cookies[j])); i += 1; j += 1',
  '  else: j += 1  // cookie too small for any remaining child',
  'return len(pairs)',
];

export const assignCookiesGreedy: ProblemDefinition<
  AssignCookiesInput,
  AssignCookiesOutput
> = {
  slug: 'assign-cookies-greedy',
  title: 'Assign Cookies (Greedy Match)',
  hook: 'Hand the smallest cookie that fits to the least greedy child so larger cookies stay free for pickier kids.',
  course: 'greedy',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Sort both children and cookies from smallest to largest. Check the least greedy remaining child against the smallest remaining cookie: if that cookie fits, hand it over right away because saving a bigger cookie helps later children more than this one. If the cookie is too small, nobody later wants it either, so toss it aside and keep the child waiting.',
  timeComplexity: 'O(n log n + m log m)',
  spaceComplexity: 'O(n + m)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'skip-small-cookie',
      label: 'Skip Too-Small Cookie',
      input: { greed: [3, 1, 2], cookies: [2, 1, 1] },
    },
    {
      id: 'save-big-cookie',
      label: 'Save Large Cookie for Later',
      input: { greed: [4, 2, 1, 3], cookies: [1, 5, 2] },
    },
    {
      id: 'all-fed',
      label: 'Every Child Fed',
      input: { greed: [3, 1, 2], cookies: [4, 2, 3, 1] },
    },
  ],
  generate(input) {
    const rawCombined: (number | string)[] = [...input.greed, '|', ...input.cookies];
    const rawDivider = input.greed.length;
    const g = [...input.greed].sort((a, b) => a - b);
    const s = [...input.cookies].sort((a, b) => a - b);
    const divider = g.length;
    const combined: (number | string)[] = [...g, '|', ...s];

    const pairs: CookieMatch[] = [];
    const wastedCookies: number[] = [];
    const childDone = new Array<boolean>(g.length).fill(false);
    const cookieStatus = new Array<'pending' | 'matched' | 'wasted'>(s.length).fill('pending');
    const steps: AnimationStep[] = [];

    const buildStates = (
      i: number,
      j: number,
      focus: 'ready' | 'match' | 'drop',
    ): TileState[] =>
      combined.map((_, idx) => {
        if (idx === divider) return 'muted';
        if (idx < divider) {
          if (childDone[idx]) return 'muted';
          if (idx === i) return focus === 'match' ? 'found' : 'compare';
          return 'idle';
        }
        const cj = idx - divider - 1;
        if (cookieStatus[cj] === 'matched') return 'muted';
        if (cookieStatus[cj] === 'wasted') return 'rejected';
        if (cj === j) {
          if (focus === 'match') return 'found';
          if (focus === 'drop') return 'rejected';
          return 'compare';
        }
        return 'idle';
      });

    const buildPointers = (
      i: number,
      j: number,
      focus: 'ready' | 'match' | 'drop',
    ): ArrayPointer[] => {
      const ptrs: ArrayPointer[] = [];
      if (i < g.length) {
        ptrs.push({
          index: i,
          label: 'child',
          tone: focus === 'match' ? 'mint' : 'sky',
        });
      }
      if (j < s.length) {
        ptrs.push({
          index: divider + 1 + j,
          label: 'cookie',
          tone: focus === 'match' ? 'mint' : 'peach',
        });
      }
      return ptrs;
    };

    const formatPairs = () =>
      pairs.length > 0 ? pairs.map((p) => `${p.greed}<-${p.cookie}`).join(', ') : 'none';

    steps.push({
      title: 'Start with Unsorted Children & Cookies',
      caption: `Left side holds child greed factors [${input.greed.join(', ')}]; right side holds cookie sizes [${input.cookies.join(', ')}].`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: rawCombined,
        states: rawCombined.map((_, idx) => (idx === rawDivider ? 'muted' : 'idle')),
        aux: [
          { label: 'Phase', value: 'Unsorted Input' },
          { label: 'Matched', value: '0' },
        ],
      },
    });

    steps.push({
      title: 'Sort Both Rows Ascending',
      caption: `Sorted greed [${g.join(', ')}] and cookies [${s.join(', ')}]. Point child at g[0]=${g[0]} and cookie at s[0]=${s[0]}.`,
      codeLine: 2,
      scene: {
        kind: 'array',
        values: combined,
        states: buildStates(0, 0, 'ready'),
        pointers: buildPointers(0, 0, 'ready'),
        aux: [
          { label: 'Children (g)', value: `[${g.join(', ')}]` },
          { label: 'Cookies (s)', value: `[${s.join(', ')}]` },
          { label: 'Matched', value: '0' },
        ],
      },
    });

    let i = 0;
    let j = 0;
    while (i < g.length && j < s.length) {
      if (s[j] >= g[i]) {
        pairs.push({ greed: g[i], cookie: s[j] });
        const states = buildStates(i, j, 'match');
        const pointers = buildPointers(i, j, 'match');
        steps.push({
          title: `Feed Child g=${g[i]} with Cookie s=${s[j]}`,
          caption: `Since s[${j}]=${s[j]} >= g[${i}]=${g[i]}, match them now. Using the smallest cookie that works keeps bigger cookies free for greedier children.`,
          codeLine: 5,
          scene: {
            kind: 'array',
            values: combined,
            states,
            pointers,
            aux: [
              { label: 'Compare', value: `${s[j]} >= ${g[i]}`, tone: 'good' },
              { label: 'Matched', value: String(pairs.length), tone: 'good' },
              { label: 'Pairs', value: formatPairs() },
            ],
          },
        });
        childDone[i] = true;
        cookieStatus[j] = 'matched';
        i += 1;
        j += 1;
      } else {
        wastedCookies.push(s[j]);
        const states = buildStates(i, j, 'drop');
        const pointers = buildPointers(i, j, 'drop');
        steps.push({
          title: `Discard Cookie s=${s[j]} (< g=${g[i]})`,
          caption: `Cookie s[${j}]=${s[j]} is smaller than g[${i}]=${g[i]}, and every child from index ${i} onward needs at least ${g[i]}, so skip this cookie.`,
          codeLine: 6,
          scene: {
            kind: 'array',
            values: combined,
            states,
            pointers,
            aux: [
              { label: 'Compare', value: `${s[j]} < ${g[i]}`, tone: 'highlight' },
              { label: 'Matched', value: String(pairs.length) },
              { label: 'Wasted', value: wastedCookies.join(', ') },
            ],
          },
        });
        cookieStatus[j] = 'wasted';
        j += 1;
      }
    }

    while (j < s.length) {
      wastedCookies.push(s[j]);
      cookieStatus[j] = 'wasted';
      j += 1;
    }
    const unmetChildren = g.slice(i);

    const finalStates: TileState[] = combined.map((_, idx) => {
      if (idx === divider) return 'muted';
      if (idx < divider) return childDone[idx] ? 'found' : 'muted';
      const cj = idx - divider - 1;
      return cookieStatus[cj] === 'matched' ? 'found' : 'rejected';
    });

    steps.push({
      title: `Satisfied ${pairs.length} of ${g.length} Children`,
      caption:
        unmetChildren.length === 0
          ? `Every child received a cookie (${formatPairs()}).`
          : `Cookies or children ran out with ${pairs.length} match(es) (${formatPairs()}); unmet greed: [${unmetChildren.join(', ')}].`,
      codeLine: 7,
      scene: {
        kind: 'array',
        values: combined,
        states: finalStates,
        aux: [
          { label: 'Satisfied', value: `${pairs.length} / ${g.length}`, tone: 'good' },
          { label: 'Pairs', value: formatPairs(), tone: 'good' },
          { label: 'Leftover', value: wastedCookies.length > 0 ? wastedCookies.join(', ') : 'none' },
        ],
      },
    });

    return {
      steps,
      output: {
        satisfied: pairs.length,
        pairs,
        wastedCookies,
        unmetChildren,
      },
    };
  },
};
