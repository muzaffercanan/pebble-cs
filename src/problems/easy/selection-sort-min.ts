import type {
  AnimationStep,
  ArrayPointer,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface SelectionSortInput {
  nums: number[];
}

export interface SelectionSortOutput {
  sorted: number[];
  swaps: number;
  comparisons: number;
}

export const selectionSortMin: ProblemDefinition<
  SelectionSortInput,
  SelectionSortOutput
> = {
  slug: 'selection-sort-min',
  title: 'Selection Sort Minimum Swap',
  hook: 'Repeatedly scan the unsorted suffix for its smallest value and swap it into the next sorted slot.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Think of lining up numbered cards on a table from smallest to largest. For each empty position on the left, you scan every remaining card to pick the smallest one and drop it into place with at most a single swap. Selection sort always performs O(n^2) comparisons, but it writes at most n - 1 swaps total.',
  timeComplexity: 'O(n^2)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'for i from 0 to n - 2:',
    '  minIdx ← i',
    '  for j from i + 1 to n - 1:',
    '    if nums[j] < nums[minIdx]:',
    '      minIdx ← j',
    '  if minIdx ≠ i:',
    '    swap nums[i] and nums[minIdx]',
    'return nums',
  ],
  presets: [
    {
      id: 'mixed-array',
      label: 'Unsorted Array',
      input: { nums: [29, 10, 14, 37, 13, 8] },
    },
    {
      id: 'already-sorted',
      label: 'Already Sorted (0 Swaps)',
      input: { nums: [4, 9, 15, 22, 31] },
    },
    {
      id: 'reverse-sorted',
      label: 'Reverse Order',
      input: { nums: [40, 30, 20, 10, 5] },
    },
  ],
  generate(input) {
    const arr = [...input.nums];
    const n = arr.length;
    const steps: AnimationStep[] = [];
    let swaps = 0;
    let comparisons = 0;

    steps.push({
      title: 'Start Selection Sort',
      caption: `Sort ${n} numbers by locking the smallest remaining value into index 0, then 1, and so on.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: [...arr],
        states: Array<TileState>(n).fill('idle'),
        aux: [
          { label: 'Sorted Prefix', value: '0' },
          { label: 'Comparisons', value: '0' },
          { label: 'Swaps', value: '0' },
        ],
      },
    });

    for (let i = 0; i < n - 1; i++) {
      let minIdx = i;

      const makeStates = (scanIdx?: number, swappedWith?: number): TileState[] =>
        arr.map((_, idx) => {
          if (idx < i) return 'found';
          if (swappedWith !== undefined && (idx === i || idx === swappedWith)) {
            return 'active';
          }
          if (idx === minIdx) return 'active';
          if (idx === scanIdx) return 'compare';
          return 'idle';
        });

      steps.push({
        title: `Select Slot ${i} (Initial Min ${arr[minIdx]})`,
        caption: `Assume nums[${i}] = ${arr[i]} is the smallest in the unsorted suffix [${i}..${n - 1}].`,
        codeLine: 2,
        scene: {
          kind: 'array',
          values: [...arr],
          states: makeStates(),
          pointers: [
            { index: i, label: 'slot', tone: 'mint' },
            { index: minIdx, label: 'min', tone: 'lemon' },
          ],
          aux: [
            { label: 'Target Slot', value: String(i) },
            { label: 'Current Min', value: `${arr[minIdx]} @ [${minIdx}]`, tone: 'highlight' },
            { label: 'Comparisons', value: String(comparisons) },
            { label: 'Swaps', value: String(swaps) },
          ],
        },
      });

      for (let j = i + 1; j < n; j++) {
        comparisons += 1;
        const isSmaller = arr[j] < arr[minIdx];

        if (isSmaller) {
          minIdx = j;
        }

        const pointers: ArrayPointer[] = [
          { index: i, label: 'slot', tone: 'mint' },
          { index: minIdx, label: 'min', tone: 'lemon' },
          { index: j, label: 'j', tone: 'sky' },
        ];

        steps.push({
          title: isSmaller
            ? `New Min ${arr[minIdx]} at Index ${minIdx}`
            : `Check Index ${j} (${arr[j]})`,
          caption: isSmaller
            ? `nums[${j}] = ${arr[j]} is smaller than the previous minimum, so update minIdx to ${j}.`
            : `nums[${j}] = ${arr[j]} is not smaller than current minimum ${arr[minIdx]}.`,
          codeLine: isSmaller ? 5 : 4,
          scene: {
            kind: 'array',
            values: [...arr],
            states: makeStates(isSmaller ? undefined : j),
            pointers,
            aux: [
              { label: 'Target Slot', value: String(i) },
              {
                label: 'Current Min',
                value: `${arr[minIdx]} @ [${minIdx}]`,
                tone: isSmaller ? 'good' : 'highlight',
              },
              { label: 'Comparisons', value: String(comparisons) },
              { label: 'Swaps', value: String(swaps) },
            ],
          },
        });
      }

      if (minIdx !== i) {
        const chosenVal = arr[minIdx];
        const displacedVal = arr[i];
        arr[minIdx] = displacedVal;
        arr[i] = chosenVal;
        swaps += 1;

        steps.push({
          title: `Swap ${chosenVal} into Slot ${i}`,
          caption: `Exchange nums[${i}] (${displacedVal}) with nums[${minIdx}] (${chosenVal}). Slot ${i} is now locked.`,
          codeLine: 7,
          scene: {
            kind: 'array',
            values: [...arr],
            states: arr.map((_, idx) => {
              if (idx <= i) return 'found';
              if (idx === minIdx) return 'compare';
              return 'idle';
            }),
            pointers: [
              { index: i, label: 'locked', tone: 'mint' },
              { index: minIdx, label: 'swapped', tone: 'peach' },
            ],
            aux: [
              { label: 'Sorted Prefix', value: String(i + 1), tone: 'good' },
              { label: 'Comparisons', value: String(comparisons) },
              { label: 'Swaps', value: String(swaps), tone: 'highlight' },
            ],
          },
        });
      } else {
        steps.push({
          title: `Keep ${arr[i]} at Slot ${i}`,
          caption: `nums[${i}] = ${arr[i]} is already the suffix minimum, so lock slot ${i} with no swap.`,
          codeLine: 6,
          scene: {
            kind: 'array',
            values: [...arr],
            states: arr.map((_, idx) => (idx <= i ? 'found' : 'idle')),
            pointers: [{ index: i, label: 'locked', tone: 'mint' }],
            aux: [
              { label: 'Sorted Prefix', value: String(i + 1), tone: 'good' },
              { label: 'Comparisons', value: String(comparisons) },
              { label: 'Swaps', value: String(swaps) },
            ],
          },
        });
      }
    }

    steps.push({
      title: 'Array Fully Sorted',
      caption: `Finished in ${comparisons} comparisons and ${swaps} swap${
        swaps === 1 ? '' : 's'
      }. Result: [${arr.join(', ')}].`,
      codeLine: 8,
      scene: {
        kind: 'array',
        values: [...arr],
        states: Array<TileState>(n).fill('found'),
        aux: [
          { label: 'Comparisons', value: String(comparisons) },
          { label: 'Total Swaps', value: String(swaps), tone: 'good' },
        ],
      },
    });

    return {
      steps,
      output: { sorted: arr, swaps, comparisons },
    };
  },
};
