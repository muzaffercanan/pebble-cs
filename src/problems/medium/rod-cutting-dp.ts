import type {
  AnimationStep,
  ArrayPointer,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface RodCuttingInput {
  prices: number[];
  length: number;
}

export interface RodCuttingOutput {
  maxRevenue: number;
  cuts: number[];
  dp: number[];
}

const PSEUDOCODE = [
  'dp = array(n + 1, 0); firstCut = array(n + 1, 0)',
  'for len = 1 to n:',
  '  for cut = 1 to len:',
  '    if prices[cut - 1] + dp[len - cut] > dp[len]:',
  '      dp[len] = prices[cut - 1] + dp[len - cut]; firstCut[len] = cut',
  'reconstruct optimal cuts from firstCut[n]',
];

export const rodCuttingDp: ProblemDefinition<RodCuttingInput, RodCuttingOutput> = {
  slug: 'rod-cutting-dp',
  title: 'Rod Cutting Revenue DP',
  hook: 'Solve shorter rod lengths left to right so each cut reuses the exact best revenue of the leftover stub.',
  course: 'dynamic-programming',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Picking the piece with the highest price-per-inch can trap you: for length 4 with prices [1, 5, 8, 9], density favors a 3-inch cut ($8) plus a 1-inch scrap ($1) for $9, while two 2-inch halves yield $10. Computing dp[0..n] bottom-up lets length L test every first cut c and pair prices[c-1] with the already optimal dp[L-c].',
  timeComplexity: 'O(n^2)',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'halves-beat-whole',
      label: 'Two Halves Beat Whole (n=4)',
      input: { prices: [1, 5, 8, 9], length: 4 },
    },
    {
      id: 'clrs-classic-6',
      label: 'Whole Rod Wins at n=6',
      input: { prices: [1, 5, 8, 9, 10, 17], length: 6 },
    },
    {
      id: 'three-piece-split',
      label: 'Three-Piece Split (n=5)',
      input: { prices: [2, 5, 6, 7, 10], length: 5 },
    },
  ],
  generate(input) {
    const { prices, length: n } = input;
    const dp: (number | null)[] = Array<number | null>(n + 1).fill(null);
    const firstCut: number[] = Array(n + 1).fill(0);
    dp[0] = 0;

    const steps: AnimationStep[] = [];
    const priceMenu = prices.slice(0, n).map((p, i) => `${i + 1}:$${p}`).join(' ');
    const displayValues = () => dp.map((v) => (v === null ? '?' : v));

    const buildStates = (
      activeLen: number | null,
      remLen: number | null,
      settledUpTo: number,
    ): TileState[] =>
      dp.map((_, idx) => {
        if (idx === activeLen) return 'active';
        if (idx === remLen) return 'compare';
        if (idx <= settledUpTo) return 'found';
        return 'idle';
      });

    steps.push({
      title: 'Seed Base Case dp[0] = 0',
      caption: `A 0-unit rod sells for $0. Larger slots start as '?' until we test cuts against prices [${priceMenu}].`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: displayValues(),
        states: buildStates(0, null, 0),
        pointers: [{ index: 0, label: 'len=0', tone: 'mint' }],
        aux: [
          { label: 'Prices', value: priceMenu, tone: 'highlight' },
          { label: 'Rod Length', value: String(n) },
        ],
      },
    });

    for (let len = 1; len <= n; len++) {
      let bestVal = -1;
      let bestCut = 1;

      for (let cut = 1; cut <= len; cut++) {
        const candidate = prices[cut - 1] + (dp[len - cut] ?? 0);
        if (candidate > bestVal) {
          bestVal = candidate;
          bestCut = cut;
        }
      }

      dp[len] = bestVal;
      firstCut[len] = bestCut;
      const rem = len - bestCut;
      const uncutVal = prices[len - 1];

      const pointers: ArrayPointer[] = [
        { index: len, label: `len=${len}`, tone: 'peach' },
        { index: rem, label: rem === 0 ? 'uncut' : `rem=${rem}`, tone: 'lemon' },
      ];

      steps.push({
        title: `Length ${len}: Best Revenue $${bestVal} (Cut ${bestCut})`,
        caption:
          rem === 0
            ? `Leaving length ${len} uncut pays $${uncutVal}, at least as much as any split.`
            : `First cut ${bestCut} ($${prices[bestCut - 1]}) plus solved stub dp[${rem}] ($${dp[rem]}) gives $${bestVal}, ${bestVal > uncutVal ? 'beating' : 'matching'} uncut $${uncutVal}.`,
        codeLine: 5,
        scene: {
          kind: 'array',
          values: displayValues(),
          states: buildStates(len, rem, len - 1),
          pointers,
          aux: [
            { label: 'Prices', value: priceMenu },
            { label: 'Best Split', value: rem === 0 ? `${len} (uncut)` : `${bestCut} + rem ${rem}`, tone: 'highlight' },
            { label: `dp[${len}]`, value: `$${bestVal}`, tone: 'good' },
          ],
        },
      });
    }

    const cuts: number[] = [];
    const chainRemainders = new Set<number>();
    let cur = n;
    while (cur > 0) {
      const c = firstCut[cur];
      cuts.push(c);
      cur -= c;
      if (cur > 0) chainRemainders.add(cur);
    }

    const numericDp = dp.map((v) => v ?? 0);
    const finalStates: TileState[] = dp.map((_, idx) => {
      if (idx === n) return 'found';
      if (chainRemainders.has(idx)) return 'compare';
      return 'muted';
    });

    steps.push({
      title: `Max Revenue for Length ${n}: $${numericDp[n]}`,
      caption: `Tracing firstCut[] from n=${n} yields optimal pieces [${cuts.join(' + ')}] totaling $${numericDp[n]}.`,
      codeLine: 6,
      scene: {
        kind: 'array',
        values: displayValues(),
        states: finalStates,
        pointers: [{ index: n, label: 'max', tone: 'mint' }],
        aux: [
          { label: 'Prices', value: priceMenu },
          { label: 'Cuts', value: `[${cuts.join(', ')}]`, tone: 'highlight' },
          { label: 'Revenue', value: `$${numericDp[n]}`, tone: 'good' },
        ],
      },
    });

    return {
      steps,
      output: {
        maxRevenue: numericDp[n],
        cuts,
        dp: numericDp,
      },
    };
  },
};
