import type { AnimationStep, ArrayPointer, ProblemDefinition, TileState } from '../../engine/types';

export interface CoinChangeInput {
  coins: number[];
  amount: number;
}

export type CoinChangeOutput = number;

export const coinChangeDp: ProblemDefinition<CoinChangeInput, CoinChangeOutput> = {
  slug: 'coin-change-dp',
  title: 'Minimum Coins Change Table',
  hook: 'Fill a row of smallest coin counts from 0 upward so greedy traps cannot fool you.',
  course: 'dynamic-programming',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Grabbing the biggest coin first can backfire — for amount 6 with coins [1, 3, 4], greedy takes 4+1+1 (3 coins) while 3+3 needs only 2. Building dp[0..amount] left to right lets each total reuse the exact best count already solved for smaller totals.',
  timeComplexity: 'O(amount * coins)',
  spaceComplexity: 'O(amount)',
  pseudocode: [
    'dp = array(amount + 1, INF); dp[0] = 0',
    'for a = 1 to amount:',
    '  for coin in coins:',
    '    if coin <= a and dp[a - coin] + 1 < dp[a]:',
    '      dp[a] = dp[a - coin] + 1',
    'return dp[amount] == INF ? -1 : dp[amount]',
  ],
  presets: [
    {
      id: 'greedy-trap',
      label: 'Greedy trap (6)',
      input: { coins: [1, 3, 4], amount: 6 },
    },
    {
      id: 'standard',
      label: 'Coins [1,2,5] -> 7',
      input: { coins: [1, 2, 5], amount: 7 },
    },
    {
      id: 'impossible',
      label: 'Impossible (5)',
      input: { coins: [2, 4], amount: 5 },
    },
  ],
  generate(input) {
    const { coins, amount } = input;
    const INF = Number.POSITIVE_INFINITY;
    const dp: number[] = Array(amount + 1).fill(INF);
    dp[0] = 0;

    const steps: AnimationStep[] = [];
    const formatValues = () => dp.map((v) => (v === INF ? '∞' : v));

    const buildStates = (
      activeIdx: number | null,
      sourceIdx: number | null,
      settledUpTo: number,
      finalMode?: 'found' | 'impossible',
    ): TileState[] =>
      dp.map((_, idx) => {
        if (finalMode === 'found') {
          return idx === amount ? 'found' : 'muted';
        }
        if (finalMode === 'impossible') {
          return idx === amount ? 'rejected' : 'muted';
        }
        if (idx === activeIdx) return 'active';
        if (idx === sourceIdx) return 'compare';
        if (idx <= settledUpTo) return 'found';
        return 'idle';
      });

    steps.push({
      title: 'Seed base case dp[0] = 0',
      caption: `Making total 0 takes 0 coins. Every larger slot starts at ∞ until we find a valid coin combo.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: formatValues(),
        states: buildStates(0, null, 0),
        pointers: [{ index: 0, label: 'a=0', tone: 'mint' }],
        aux: [
          { label: 'Coins', value: `[${coins.join(', ')}]`, tone: 'highlight' },
          { label: 'Goal', value: `amount ${amount}` },
        ],
      },
    });

    for (let a = 1; a <= amount; a++) {
      let bestCoin: number | null = null;
      let bestPrev: number | null = null;

      for (const coin of coins) {
        if (coin <= a && dp[a - coin] + 1 < dp[a]) {
          dp[a] = dp[a - coin] + 1;
          bestCoin = coin;
          bestPrev = a - coin;
        }
      }

      const pointers: ArrayPointer[] = [{ index: a, label: `a=${a}`, tone: 'sky' }];
      if (bestPrev !== null) {
        pointers.push({ index: bestPrev, label: `-${bestCoin}`, tone: 'peach' });
      }

      steps.push({
        title:
          bestCoin !== null
            ? `Amount ${a}: best is ${dp[a]} coin${dp[a] === 1 ? '' : 's'}`
            : `Amount ${a}: unreachable`,
        caption:
          bestCoin !== null && bestPrev !== null
            ? `Using coin ${bestCoin} builds on dp[${bestPrev}] = ${dp[bestPrev]}, giving ${dp[a]} total coin${dp[a] === 1 ? '' : 's'}. No other coin beats that count.`
            : `No coin in [${coins.join(', ')}] lands on a reachable smaller slot, so dp[${a}] stays ∞.`,
        codeLine: bestCoin !== null ? 5 : 4,
        scene: {
          kind: 'array',
          values: formatValues(),
          states: buildStates(a, bestPrev, a - 1),
          pointers,
          aux: [
            { label: 'Coins', value: `[${coins.join(', ')}]` },
            {
              label: `dp[${a}]`,
              value:
                bestCoin !== null && bestPrev !== null
                  ? `dp[${bestPrev}] + 1 = ${dp[a]} (coin ${bestCoin})`
                  : '∞ (none)',
              tone: bestCoin !== null ? 'good' : 'highlight',
            },
          ],
        },
      });
    }

    const answer = dp[amount] === INF ? -1 : dp[amount];

    steps.push({
      title: answer === -1 ? `Cannot make ${amount}` : `Minimum coins for ${amount}: ${answer}`,
      caption:
        answer === -1
          ? `dp[${amount}] remained ∞, meaning no combination of [${coins.join(', ')}] adds up to ${amount}. Return -1.`
          : `Read the final slot dp[${amount}] = ${answer}. Every sub-amount behind it was already optimal.`,
      codeLine: 6,
      scene: {
        kind: 'array',
        values: formatValues(),
        states: buildStates(null, null, amount, answer === -1 ? 'impossible' : 'found'),
        pointers: [{ index: amount, label: 'ans', tone: answer === -1 ? 'peach' : 'mint' }],
        aux: [
          { label: 'Coins', value: `[${coins.join(', ')}]` },
          { label: 'Answer', value: String(answer), tone: answer === -1 ? 'highlight' : 'good' },
        ],
      },
    });

    return { steps, output: answer };
  },
};
