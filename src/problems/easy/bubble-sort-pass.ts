import type { AnimationStep, ArrayPointer, ProblemDefinition, TileState } from '../../engine/types';

export interface BubbleSortInput {
  values: number[];
}

export const bubbleSortPass: ProblemDefinition<BubbleSortInput, number[]> = {
  slug: 'bubble-sort-pass',
  title: 'Bubble Sort Adjacent Passes',
  hook: 'Repeatedly compare neighboring elements and swap out-of-order pairs so the largest unsorted value drifts to the right each pass.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Imagine air bubbles rising through water: in each left-to-right sweep, whenever a heavier number sits to the left of a lighter one, they trade places. By the end of pass one, the largest number is guaranteed to rest in the final slot, shrinking the unsorted prefix by one. If a full sweep finishes without a single swap, every neighbor is already ordered and we can stop early.',
  timeComplexity: 'O(n²)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'for pass = 0 to n - 2:',
    '  swapped = false',
    '  for j = 0 to n - 2 - pass:',
    '    if arr[j] > arr[j + 1]:',
    '      swap(arr[j], arr[j + 1]); swapped = true',
    '  if not swapped: break',
    'return arr',
  ],
  presets: [
    {
      id: 'standard',
      label: 'Unsorted [5, 1, 4, 2, 8]',
      input: { values: [5, 1, 4, 2, 8] },
    },
    {
      id: 'nearly-sorted',
      label: 'Early Exit [1, 2, 4, 3, 5]',
      input: { values: [1, 2, 4, 3, 5] },
    },
    {
      id: 'reversed',
      label: 'Reversed [4, 3, 2, 1]',
      input: { values: [4, 3, 2, 1] },
    },
  ],
  generate(input) {
    const arr = [...input.values];
    const n = arr.length;
    const steps: AnimationStep[] = [];
    let totalSwaps = 0;

    const buildStates = (
      sortedFrom: number,
      highlights: Record<number, TileState> = {},
    ): TileState[] =>
      arr.map((_, idx) => {
        if (highlights[idx]) return highlights[idx];
        return idx >= sortedFrom ? 'found' : 'idle';
      });

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      sortedFrom: number,
      highlights: Record<number, TileState> = {},
      pointers: ArrayPointer[] = [],
      passLabel = '-',
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'array',
          values: [...arr],
          states: buildStates(sortedFrom, highlights),
          pointers,
          aux: [
            { label: 'Pass', value: passLabel },
            { label: 'Swaps', value: String(totalSwaps), tone: totalSwaps > 0 ? 'highlight' : 'default' },
            {
              label: 'Settled Tail',
              value: `${Math.max(0, n - sortedFrom)} / ${n}`,
              tone: sortedFrom === 0 ? 'good' : 'default',
            },
          ],
        },
      });
    };

    pushStep(
      'Initial Array',
      `Start with ${n} unsorted items. Each pass sweeps left to right and bubbles one maximum into place.`,
      1,
      n,
    );

    let sortedFrom = n;
    for (let pass = 0; pass < n - 1; pass++) {
      let swapped = false;
      const limit = n - 1 - pass;
      const passLabel = `${pass + 1}`;

      for (let j = 0; j < limit; j++) {
        const left = arr[j];
        const right = arr[j + 1];
        const pointers: ArrayPointer[] = [
          { index: j, label: 'j', tone: 'sky' },
          { index: j + 1, label: 'j+1', tone: 'peach' },
        ];

        pushStep(
          `Compare ${left} and ${right}`,
          left > right
            ? `${left} > ${right}, so this adjacent pair is out of order and needs a swap.`
            : `${left} <= ${right}, so these neighbors are already in order.`,
          4,
          sortedFrom,
          { [j]: 'compare', [j + 1]: 'compare' },
          pointers,
          passLabel,
        );

        if (left > right) {
          arr[j] = right;
          arr[j + 1] = left;
          swapped = true;
          totalSwaps += 1;

          pushStep(
            `Swap ${left} and ${right}`,
            `Swapped indices ${j} and ${j + 1}. The larger value ${left} moves one slot to the right.`,
            5,
            sortedFrom,
            { [j]: 'active', [j + 1]: 'active' },
            pointers,
            passLabel,
          );
        }
      }

      if (!swapped) {
        sortedFrom = 0;
        pushStep(
          'Early Exit Triggered',
          `Pass ${pass + 1} made zero swaps, proving every remaining pair is already sorted.`,
          6,
          0,
          {},
          [],
          passLabel,
        );
        break;
      }

      sortedFrom = limit;
      pushStep(
        `Pass ${pass + 1} Settled ${arr[limit]}`,
        `Value ${arr[limit]} reached its final sorted position at index ${limit}.`,
        1,
        sortedFrom,
        { [limit]: 'found' },
        [{ index: limit, label: 'settled', tone: 'mint' }],
        passLabel,
      );
    }

    pushStep(
      'Array Sorted',
      `Finished sorting [${arr.join(', ')}] in ${totalSwaps} swap${totalSwaps === 1 ? '' : 's'}.`,
      7,
      0,
      {},
      [],
      'done',
    );

    return { steps, output: arr };
  },
};
