import type { AnimationStep, ProblemDefinition, TileState } from '../../engine/types';

export interface TwoSumInput {
  numbers: number[];
  target: number;
}

export type TwoSumOutput = [number, number] | null;

export const twoSumSorted: ProblemDefinition<TwoSumInput, TwoSumOutput> = {
  slug: 'two-sum-sorted',
  title: 'Two Sum on a Sorted Shelf',
  hook: 'Walk two fingers inward from opposite ends instead of checking every pair.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Because the tiles are already lined up from smallest to largest, your sum tells you which direction to nudge. Too small? Move the left finger right to pick up a bigger tile. Too large? Move the right finger left to drop weight. One pass, zero extra memory.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'left = 0, right = numbers.length - 1',
    'while left < right:',
    '  sum = numbers[left] + numbers[right]',
    '  if sum == target: return [left, right]',
    '  if sum < target: left += 1',
    '  else: right -= 1',
    'return null',
  ],
  presets: [
    {
      id: 'classic',
      label: 'Target 13',
      input: { numbers: [2, 4, 6, 7, 9, 11, 15], target: 13 },
    },
    {
      id: 'tight',
      label: 'Target 18',
      input: { numbers: [1, 3, 5, 8, 10, 14, 19], target: 18 },
    },
    {
      id: 'no-match',
      label: 'No pair (20)',
      input: { numbers: [2, 5, 7, 10, 12], target: 20 },
    },
  ],
  generate(input) {
    const { numbers, target } = input;
    const steps: AnimationStep[] = [];
    let left = 0;
    let right = numbers.length - 1;

    const buildStates = (
      l: number,
      r: number,
      mode: 'compare' | 'found' | 'done-none',
    ): TileState[] =>
      numbers.map((_, idx) => {
        if (mode === 'done-none') return 'muted';
        if (idx < l || idx > r) return 'muted';
        if (idx === l || idx === r) return mode === 'found' ? 'found' : 'active';
        return 'idle';
      });

    steps.push({
      title: 'Place fingers at both ends',
      caption: `Start with L at index 0 (${numbers[0]}) and R at index ${right} (${numbers[right]}). Every number between them sits in sorted order.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: numbers,
        states: buildStates(left, right, 'compare'),
        pointers: [
          { index: left, label: 'L', tone: 'sky' },
          { index: right, label: 'R', tone: 'peach' },
        ],
        aux: [
          { label: 'Target', value: String(target), tone: 'highlight' },
          { label: 'Range', value: `[${left}..${right}]` },
        ],
      },
    });

    while (left < right) {
      const sum = numbers[left] + numbers[right];

      steps.push({
        title: `Check ${numbers[left]} + ${numbers[right]} = ${sum}`,
        caption:
          sum === target
            ? `Exact hit! ${numbers[left]} and ${numbers[right]} add up right to ${target}.`
            : sum < target
              ? `${sum} is short of ${target}. Since R is already the biggest tile left in play, moving L rightward is the only way to raise the sum.`
              : `${sum} overshoots ${target}. Since L is already the smallest tile left in play, pulling R leftward is the only way to lower the sum.`,
        codeLine: sum === target ? 4 : sum < target ? 5 : 6,
        scene: {
          kind: 'array',
          values: numbers,
          states: buildStates(left, right, sum === target ? 'found' : 'compare'),
          pointers: [
            { index: left, label: 'L', tone: sum === target ? 'mint' : 'sky' },
            { index: right, label: 'R', tone: sum === target ? 'mint' : 'peach' },
          ],
          aux: [
            { label: 'Target', value: String(target) },
            {
              label: 'L + R',
              value: `${numbers[left]} + ${numbers[right]} = ${sum}`,
              tone: sum === target ? 'good' : 'highlight',
            },
          ],
        },
      });

      if (sum === target) {
        return { steps, output: [left, right] };
      }

      if (sum < target) {
        left += 1;
      } else {
        right -= 1;
      }
    }

    steps.push({
      title: 'Fingers met — no matching pair',
      caption: `L and R crossed without finding two tiles that sum to ${target}. We ruled out every pair in linear time.`,
      codeLine: 7,
      scene: {
        kind: 'array',
        values: numbers,
        states: buildStates(left, right, 'done-none'),
        aux: [
          { label: 'Target', value: String(target) },
          { label: 'Result', value: 'null' },
        ],
      },
    });

    return { steps, output: null };
  },
};
