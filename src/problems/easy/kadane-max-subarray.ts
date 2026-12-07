import type {
  AnimationStep,
  ArrayPointer,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface KadaneInput {
  nums: number[];
}

export interface KadaneOutput {
  maxSum: number;
  start: number;
  end: number;
}

export const kadaneMaxSubarray: ProblemDefinition<KadaneInput, KadaneOutput> = {
  slug: 'kadane-max-subarray',
  title: "Kadane's Best Streak",
  hook: 'Scan left to right and drop any prefix whose running total drags the next number down.',
  course: 'dynamic-programming',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Think of tracking your best streak of daily gains and losses. At each new day, you face one tiny choice: tack today onto your current streak, or toss the old streak aside and start fresh with today alone. Carrying a negative running sum can only hurt whatever comes next, so resetting whenever the streak drops below zero finds the best contiguous subarray in one pass.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'cur ← nums[0]; best ← nums[0]',
    'for i from 1 to n - 1:',
    '  if cur + nums[i] < nums[i]:',
    '    cur ← nums[i]   // start fresh',
    '  else:',
    '    cur ← cur + nums[i]   // extend',
    '  best ← max(best, cur)',
    'return best',
  ],
  presets: [
    {
      id: 'classic-dip',
      label: 'Classic Mixed Array',
      input: { nums: [-2, 1, -3, 4, -1, 2, 1, -5, 4] },
    },
    {
      id: 'fresh-start',
      label: 'Big Drop Forces Reset',
      input: { nums: [3, -6, 2, 5, -1, 4] },
    },
    {
      id: 'all-negative',
      label: 'All Negative Trap',
      input: { nums: [-8, -3, -6, -2, -5] },
    },
  ],
  generate(input) {
    const { nums } = input;
    const n = nums.length;
    const steps: AnimationStep[] = [];

    let cur = nums[0];
    let curStart = 0;
    let best = nums[0];
    let bestStart = 0;
    let bestEnd = 0;

    const makeStates = (
      activeStart: number,
      activeEnd: number,
      highlightIdx?: number,
      rejectedEnd?: number,
    ): TileState[] =>
      nums.map((_, idx) => {
        if (idx === highlightIdx) return 'found';
        if (idx >= activeStart && idx <= activeEnd) return 'active';
        if (rejectedEnd !== undefined && idx <= rejectedEnd) return 'rejected';
        return 'muted';
      });

    steps.push({
      title: 'Initialize Streak at Index 0',
      caption: `Start with nums[0] = ${nums[0]}. Both current streak sum and best sum begin at ${nums[0]}.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: nums,
        states: makeStates(0, 0),
        pointers: [{ index: 0, label: 'i', tone: 'sky' }],
        aux: [
          { label: 'Current Sum', value: String(cur), tone: 'highlight' },
          { label: 'Best Sum', value: String(best), tone: 'good' },
          { label: 'Best Range', value: '[0..0]' },
        ],
      },
    });

    for (let i = 1; i < n; i++) {
      const val = nums[i];
      const extended = cur + val;
      const startFresh = extended < val;

      if (startFresh) {
        const droppedEnd = i - 1;
        cur = val;
        curStart = i;

        const pointers: ArrayPointer[] = [
          { index: i, label: 'start', tone: 'peach' },
        ];

        steps.push({
          title: `Start Fresh at Index ${i} (${val})`,
          caption: `Extending gave ${extended}, which is worse than starting fresh at ${val}. Drop the negative prefix and reset streak to [${i}..${i}].`,
          codeLine: 4,
          scene: {
            kind: 'array',
            values: nums,
            states: makeStates(curStart, i, undefined, droppedEnd),
            pointers,
            aux: [
              { label: 'Decision', value: 'Start Fresh', tone: 'highlight' },
              { label: 'Current Sum', value: String(cur) },
              { label: 'Best Sum', value: String(best), tone: 'good' },
            ],
          },
        });
      } else {
        cur = extended;

        const pointers: ArrayPointer[] = [
          { index: curStart, label: 'start', tone: 'lemon' },
          { index: i, label: 'i', tone: 'sky' },
        ];

        steps.push({
          title: `Extend Streak to Index ${i} (${val})`,
          caption: `Adding ${val} yields ${cur}, beating a fresh start of ${val}. Keep the streak [${curStart}..${i}].`,
          codeLine: 6,
          scene: {
            kind: 'array',
            values: nums,
            states: makeStates(curStart, i),
            pointers,
            aux: [
              { label: 'Decision', value: 'Extend' },
              { label: 'Current Sum', value: String(cur), tone: 'highlight' },
              { label: 'Best Sum', value: String(best), tone: 'good' },
            ],
          },
        });
      }

      if (cur > best) {
        best = cur;
        bestStart = curStart;
        bestEnd = i;

        const recordStates: TileState[] = nums.map((_, idx) =>
          idx >= bestStart && idx <= bestEnd ? 'found' : 'muted',
        );

        steps.push({
          title: `New Best Streak: ${best}`,
          caption: `Current sum ${cur} beats the previous record. Best subarray is now [${bestStart}..${bestEnd}] with sum ${best}.`,
          codeLine: 7,
          scene: {
            kind: 'array',
            values: nums,
            states: recordStates,
            pointers: [
              { index: bestStart, label: 'bestL', tone: 'mint' },
              { index: bestEnd, label: 'bestR', tone: 'mint' },
            ],
            aux: [
              { label: 'Current Sum', value: String(cur) },
              { label: 'Best Sum', value: String(best), tone: 'good' },
              { label: 'Best Range', value: `[${bestStart}..${bestEnd}]`, tone: 'good' },
            ],
          },
        });
      }
    }

    steps.push({
      title: `Best Subarray Sum is ${best}`,
      caption: `Scan complete. The maximum contiguous subarray is [${bestStart}..${bestEnd}] = [${nums
        .slice(bestStart, bestEnd + 1)
        .join(', ')}] with total ${best}.`,
      codeLine: 8,
      scene: {
        kind: 'array',
        values: nums,
        states: nums.map((_, idx) =>
          idx >= bestStart && idx <= bestEnd ? 'found' : 'muted',
        ),
        pointers: [
          { index: bestStart, label: 'start', tone: 'mint' },
          { index: bestEnd, label: 'end', tone: 'mint' },
        ],
        aux: [
          { label: 'Max Sum', value: String(best), tone: 'good' },
          { label: 'Range', value: `[${bestStart}..${bestEnd}]`, tone: 'good' },
        ],
      },
    });

    return {
      steps,
      output: { maxSum: best, start: bestStart, end: bestEnd },
    };
  },
};
