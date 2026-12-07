import type { AnimationStep, ArrayPointer, ProblemDefinition, TileState } from '../../engine/types';

export interface HouseRobberInput {
  houses: number[];
}

export type HouseRobberOutput = number;

export const houseRobberDp: ProblemDefinition<HouseRobberInput, HouseRobberOutput> = {
  slug: 'house-robber-dp',
  title: 'House Robber Adjacent Skip',
  hook: 'At each house, choose between skipping it or pairing its stash with the best total two doors back.',
  course: 'dynamic-programming',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Taking every other house can miss a bigger payout when skipping two in a row lines up two rich houses on the ends. Walking down the street while keeping dp[i] — the best haul using houses 0..i — turns every stop into a two-way comparison: keep dp[i-1], or take houses[i] plus dp[i-2].',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(n)',
  pseudocode: [
    'dp[0] = houses[0]',
    'for i = 1 to n - 1:',
    '  skip = dp[i - 1]',
    '  rob = houses[i] + (i >= 2 ? dp[i - 2] : 0)',
    '  dp[i] = max(skip, rob)',
    'return dp[n - 1]',
  ],
  presets: [
    {
      id: 'classic',
      label: 'Classic [2,7,9,3,1]',
      input: { houses: [2, 7, 9, 3, 1] },
    },
    {
      id: 'gap-two',
      label: 'Skip-Two Trap [2,1,1,2]',
      input: { houses: [2, 1, 1, 2] },
    },
    {
      id: 'street',
      label: 'Mixed Row [4,6,3,8,5,7]',
      input: { houses: [4, 6, 3, 8, 5, 7] },
    },
  ],
  generate(input) {
    const houses = [...input.houses];
    const n = houses.length;
    const dp: number[] = Array(n).fill(0);
    const took: boolean[] = Array(n).fill(false);
    const steps: AnimationStep[] = [];

    const formatDp = (filledUpTo: number) =>
      `[${dp.map((v, idx) => (idx <= filledUpTo ? String(v) : '·')).join(', ')}]`;

    dp[0] = houses[0];
    took[0] = true;

    steps.push({
      title: `Base case: take house 0 for ${houses[0]}`,
      caption: `With only one house available, taking house 0 gives dp[0] = ${houses[0]}.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: houses,
        states: houses.map((_, idx) => (idx === 0 ? 'found' : 'idle')),
        pointers: [{ index: 0, label: 'i=0', tone: 'mint' }],
        aux: [
          { label: 'dp[]', value: formatDp(0) },
          { label: 'Best Total', value: String(dp[0]), tone: 'good' },
        ],
      },
    });

    for (let i = 1; i < n; i++) {
      const skipVal = dp[i - 1];
      const prevTwo = i >= 2 ? dp[i - 2] : 0;
      const robVal = houses[i] + prevTwo;
      const chooseRob = robVal > skipVal;

      dp[i] = chooseRob ? robVal : skipVal;
      took[i] = chooseRob;

      const compareIdx = chooseRob ? (i >= 2 ? i - 2 : null) : i - 1;
      const states: TileState[] = houses.map((_, idx) => {
        if (idx === i) return chooseRob ? 'active' : 'rejected';
        if (idx === compareIdx) return 'compare';
        if (idx < i) return 'muted';
        return 'idle';
      });

      const pointers: ArrayPointer[] = [{ index: i, label: `i=${i}`, tone: 'sky' }];
      if (compareIdx !== null) {
        pointers.push({
          index: compareIdx,
          label: chooseRob ? 'i-2' : 'i-1',
          tone: chooseRob ? 'mint' : 'peach',
        });
      }

      steps.push({
        title: chooseRob
          ? `House ${i} (${houses[i]}): rob for ${robVal}`
          : `House ${i} (${houses[i]}): skip and keep ${skipVal}`,
        caption: chooseRob
          ? `Robbing gives ${houses[i]} + ${prevTwo} = ${robVal}, beating skip = ${skipVal}. Record dp[${i}] = ${dp[i]}.`
          : `Skipping keeps dp[${i - 1}] = ${skipVal}, which is at least as good as robbing (${houses[i]} + ${prevTwo} = ${robVal}).`,
        codeLine: 5,
        scene: {
          kind: 'array',
          values: houses,
          states,
          pointers,
          aux: [
            { label: 'Skip vs Rob', value: `${skipVal} vs ${robVal}`, tone: 'highlight' },
            { label: 'dp[]', value: formatDp(i) },
            { label: `dp[${i}]`, value: String(dp[i]), tone: 'good' },
          ],
        },
      });
    }

    const chosen = new Set<number>();
    let idx = n - 1;
    while (idx >= 0) {
      if (took[idx]) {
        chosen.add(idx);
        idx -= 2;
      } else {
        idx -= 1;
      }
    }

    const pickedHouses = Array.from(chosen).sort((a, b) => a - b);
    const pickedSumExpr = pickedHouses.map((h) => houses[h]).join(' + ');

    steps.push({
      title: `Maximum loot is ${dp[n - 1]}`,
      caption: `Backtracking picks non-adjacent houses [${pickedHouses.join(', ')}] (${pickedSumExpr} = ${dp[n - 1]}).`,
      codeLine: 6,
      scene: {
        kind: 'array',
        values: houses,
        states: houses.map((_, h) => (chosen.has(h) ? 'found' : 'muted')),
        pointers: [{ index: n - 1, label: 'ans', tone: 'mint' }],
        aux: [
          { label: 'Picked Indices', value: `[${pickedHouses.join(', ')}]` },
          { label: 'dp[]', value: formatDp(n - 1) },
          { label: 'Max Loot', value: String(dp[n - 1]), tone: 'good' },
        ],
      },
    });

    return { steps, output: dp[n - 1] };
  },
};
