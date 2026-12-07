import type { AnimationStep, ArrayPointer, ProblemDefinition, TileState } from '../../engine/types';

export interface LisInput {
  nums: number[];
}

export type LisOutput = number;

export const longestIncreasingSubseq: ProblemDefinition<LisInput, LisOutput> = {
  slug: 'longest-increasing-subseq',
  title: 'Longest Increasing Subsequence',
  hook: 'Score each number by the longest rising chain that can end right at its slot.',
  course: 'dynamic-programming',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'A subsequence can skip elements, so a single greedy pass misses longer chains that start later at a smaller value. Instead, walk left to right and ask each number which smaller number to its left already anchors the longest chain. Adding 1 to that best predecessor builds the global maximum step by step.',
  timeComplexity: 'O(n^2)',
  spaceComplexity: 'O(n)',
  pseudocode: [
    'dp = array(n, 1); parent = array(n, -1)',
    'for i = 1 to n - 1:',
    '  for j = 0 to i - 1:',
    '    if nums[j] < nums[i] and dp[j] + 1 > dp[i]:',
    '      dp[i] = dp[j] + 1; parent[i] = j',
    'return max(dp)',
  ],
  presets: [
    {
      id: 'classic',
      label: 'Classic [10,9,2,5,3,7,101]',
      input: { nums: [10, 9, 2, 5, 3, 7, 101] },
    },
    {
      id: 'zigzag',
      label: 'Zigzag [3,1,4,2,5,6]',
      input: { nums: [3, 1, 4, 2, 5, 6] },
    },
    {
      id: 'falling',
      label: 'Falling [9,7,5,3,1]',
      input: { nums: [9, 7, 5, 3, 1] },
    },
  ],
  generate(input) {
    const nums = [...input.nums];
    const n = nums.length;
    const dp: number[] = Array(n).fill(1);
    const parent: number[] = Array(n).fill(-1);
    const steps: AnimationStep[] = [];

    const buildStates = (activeIdx: number | null, predIdx: number | null, settledUpTo: number): TileState[] =>
      nums.map((_, idx) => {
        if (idx === activeIdx) return 'active';
        if (idx === predIdx) return 'compare';
        if (idx <= settledUpTo) return 'muted';
        return 'idle';
      });

    steps.push({
      title: 'Initialize every dp[i] = 1',
      caption: 'Every number forms a valid increasing subsequence of length 1 by itself before we check earlier values.',
      codeLine: 1,
      scene: {
        kind: 'array',
        values: nums,
        states: buildStates(0, null, -1),
        pointers: [{ index: 0, label: 'i=0', tone: 'mint' }],
        aux: [
          { label: 'dp[]', value: `[${dp.join(', ')}]` },
          { label: 'Best Length', value: '1', tone: 'highlight' },
        ],
      },
    });

    let bestLen = 1;
    let bestEnd = 0;

    for (let i = 1; i < n; i++) {
      let bestJ = -1;

      for (let j = 0; j < i; j++) {
        if (nums[j] < nums[i] && dp[j] + 1 > dp[i]) {
          dp[i] = dp[j] + 1;
          parent[i] = j;
          bestJ = j;
        }
      }

      if (dp[i] > bestLen) {
        bestLen = dp[i];
        bestEnd = i;
      }

      const pointers: ArrayPointer[] = [{ index: i, label: `i=${i}`, tone: 'sky' }];
      if (bestJ !== -1) {
        pointers.push({ index: bestJ, label: `j=${bestJ}`, tone: 'peach' });
      }

      steps.push({
        title:
          bestJ !== -1
            ? `Extend chain at nums[${i}] = ${nums[i]} to length ${dp[i]}`
            : `Start fresh chain at nums[${i}] = ${nums[i]}`,
        caption:
          bestJ !== -1
            ? `nums[${bestJ}] = ${nums[bestJ]} < ${nums[i]} gives the longest predecessor (dp[${bestJ}] = ${dp[bestJ]}), so dp[${i}] becomes ${dp[i]}.`
            : `No earlier value is strictly smaller than ${nums[i]}, so dp[${i}] stays 1.`,
        codeLine: bestJ !== -1 ? 5 : 4,
        scene: {
          kind: 'array',
          values: nums,
          states: buildStates(i, bestJ !== -1 ? bestJ : null, i - 1),
          pointers,
          aux: [
            { label: 'dp[]', value: `[${dp.join(', ')}]` },
            { label: `dp[${i}]`, value: String(dp[i]), tone: bestJ !== -1 ? 'good' : 'default' },
            { label: 'Best Length', value: String(bestLen), tone: 'highlight' },
          ],
        },
      });
    }

    const chosenIndices = new Set<number>();
    const chainValues: number[] = [];
    for (let cur = bestEnd; cur !== -1; cur = parent[cur]) {
      chosenIndices.add(cur);
      chainValues.push(nums[cur]);
    }
    chainValues.reverse();

    const finalStates: TileState[] = nums.map((_, idx) => (chosenIndices.has(idx) ? 'found' : 'muted'));

    steps.push({
      title: `Longest increasing subsequence has length ${bestLen}`,
      caption: `Following parent links back from index ${bestEnd} recovers [${chainValues.join(', ')}] with length ${bestLen}.`,
      codeLine: 6,
      scene: {
        kind: 'array',
        values: nums,
        states: finalStates,
        pointers: [{ index: bestEnd, label: 'end', tone: 'mint' }],
        aux: [
          { label: 'dp[]', value: `[${dp.join(', ')}]` },
          { label: 'LIS', value: `[${chainValues.join(', ')}]`, tone: 'good' },
          { label: 'Answer', value: String(bestLen), tone: 'good' },
        ],
      },
    });

    return { steps, output: bestLen };
  },
};
