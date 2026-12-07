import type {
  AnimationStep,
  ArrayPointer,
  AuxItem,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface SlidingWindowInput {
  nums: number[];
  k: number;
}

export interface SlidingWindowOutput {
  maxSum: number;
  startIndex: number;
}

function makeScene(
  nums: number[],
  states: TileState[],
  pointers: ArrayPointer[],
  aux: AuxItem[],
) {
  return {
    kind: 'array' as const,
    values: nums,
    states,
    pointers,
    aux,
  };
}

export const slidingWindowMaxSum: ProblemDefinition<
  SlidingWindowInput,
  SlidingWindowOutput
> = {
  slug: 'sliding-window-max-sum',
  title: 'Fixed Sliding Window Sum',
  hook: 'Reuse the previous window sum by dropping one tile on the left and adding one on the right.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Imagine sliding a cardboard frame of width k across a row of numbered tiles. Instead of recounting every tile inside the frame after each shift, subtract the single tile that just fell out the back and add the single tile that entered the front. Every tile is added once and subtracted at most once, turning a repeated recount into one smooth pass.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'windowSum = sum(nums[0..k-1])',
    'bestSum = windowSum; bestStart = 0',
    'for right = k to n - 1:',
    '  windowSum += nums[right] - nums[right - k]',
    '  if windowSum > bestSum:',
    '    bestSum = windowSum; bestStart = right - k + 1',
    'return bestSum, bestStart',
  ],
  presets: [
    {
      id: 'peak-middle',
      label: 'Peak in middle (k = 3)',
      input: { nums: [4, 2, 7, 1, 9, 3, 5], k: 3 },
    },
    {
      id: 'negatives-late',
      label: 'Negatives then late surge (k = 3)',
      input: { nums: [5, -3, 2, -1, 6, 4, 2], k: 3 },
    },
    {
      id: 'full-width',
      label: 'Window equals full array (k = 4)',
      input: { nums: [3, 6, 2, 5], k: 4 },
    },
  ],
  generate(input) {
    const { nums, k } = input;
    const n = nums.length;
    const steps: AnimationStep[] = [];

    let windowSum = 0;
    for (let i = 0; i < k; i++) {
      windowSum += nums[i];
    }

    let bestSum = windowSum;
    let bestStart = 0;

    const initialStates: TileState[] = nums.map((_, i) =>
      i < k ? 'active' : 'idle',
    );
    steps.push({
      title: 'Seed initial window',
      caption: `Sum the first ${k} tiles [0..${k - 1}] to get windowSum = ${windowSum}, which also becomes our initial best.`,
      codeLine: 1,
      scene: makeScene(
        nums,
        initialStates,
        [
          { index: 0, label: 'L', tone: 'sky' },
          { index: k - 1, label: 'R', tone: 'peach' },
        ],
        [
          { label: 'Window', value: `[0..${k - 1}]` },
          { label: 'Current Sum', value: String(windowSum), tone: 'highlight' },
          { label: 'Best Sum', value: String(bestSum), tone: 'good' },
        ],
      ),
    });

    for (let right = k; right < n; right++) {
      const leftOut = right - k;
      const leftIn = leftOut + 1;
      const dropped = nums[leftOut];
      const added = nums[right];
      const prevSum = windowSum;
      windowSum = windowSum - dropped + added;

      const slideStates: TileState[] = nums.map((_, i) => {
        if (i === leftOut) return 'rejected';
        if (i === right) return 'compare';
        if (i >= leftIn && i < right) return 'active';
        return 'muted';
      });

      steps.push({
        title: `Slide to [${leftIn}..${right}]`,
        caption: `Drop nums[${leftOut}] = ${dropped} and add nums[${right}] = ${added}: ${prevSum} - ${dropped} + ${added} = ${windowSum}.`,
        codeLine: 4,
        scene: makeScene(
          nums,
          slideStates,
          [
            { index: leftOut, label: '-out', tone: 'peach' },
            { index: leftIn, label: 'L', tone: 'sky' },
            { index: right, label: '+in', tone: 'mint' },
          ],
          [
            { label: 'Window', value: `[${leftIn}..${right}]` },
            { label: 'Current Sum', value: String(windowSum), tone: 'highlight' },
            { label: 'Best Sum', value: String(bestSum), tone: 'good' },
          ],
        ),
      });

      if (windowSum > bestSum) {
        bestSum = windowSum;
        bestStart = leftIn;

        const recordStates: TileState[] = nums.map((_, i) =>
          i >= leftIn && i <= right ? 'found' : 'muted',
        );

        steps.push({
          title: `New best sum: ${bestSum}`,
          caption: `Current sum ${windowSum} beats the previous best, so record window [${bestStart}..${right}] as the leader.`,
          codeLine: 6,
          scene: makeScene(
            nums,
            recordStates,
            [
              { index: leftIn, label: 'L', tone: 'mint' },
              { index: right, label: 'R', tone: 'mint' },
            ],
            [
              { label: 'Window', value: `[${leftIn}..${right}]` },
              { label: 'Current Sum', value: String(windowSum), tone: 'good' },
              { label: 'Best Sum', value: String(bestSum), tone: 'good' },
            ],
          ),
        });
      }
    }

    const finalStates: TileState[] = nums.map((_, i) =>
      i >= bestStart && i < bestStart + k ? 'found' : 'muted',
    );
    steps.push({
      title: 'Best window confirmed',
      caption: `Finished scanning all ${n - k + 1} windows. Maximum sum is ${bestSum} across indices [${bestStart}..${bestStart + k - 1}].`,
      codeLine: 7,
      scene: makeScene(
        nums,
        finalStates,
        [
          { index: bestStart, label: 'best L', tone: 'mint' },
          { index: bestStart + k - 1, label: 'best R', tone: 'mint' },
        ],
        [
          { label: 'Best Range', value: `[${bestStart}..${bestStart + k - 1}]`, tone: 'good' },
          { label: 'Max Sum', value: String(bestSum), tone: 'good' },
        ],
      ),
    });

    return {
      steps,
      output: { maxSum: bestSum, startIndex: bestStart },
    };
  },
};
