import type { AnimationStep, ArrayPointer, ProblemDefinition, TileState } from '../../engine/types';

export interface MergeTwoSortedInput {
  left: number[];
  right: number[];
}

export type MergeTwoSortedOutput = number[];

export const mergeTwoSorted: ProblemDefinition<MergeTwoSortedInput, MergeTwoSortedOutput> = {
  slug: 'merge-two-sorted',
  title: 'Merge Two Sorted Lists',
  hook: 'Zip two sorted rows into one by always taking the smaller front tile.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Because both lists are already sorted, the smallest remaining value must be sitting right at the front of either the left list or the right list. Comparing just those two front tiles picks the next winner in constant time without ever looking behind. Once one list runs dry, the leftovers from the other list slide straight onto the end in order.',
  timeComplexity: 'O(n + m)',
  spaceComplexity: 'O(n + m)',
  pseudocode: [
    'i = 0, j = 0, merged = []',
    'while i < left.length and j < right.length:',
    '  if left[i] <= right[j]: merged.push(left[i]); i += 1',
    '  else: merged.push(right[j]); j += 1',
    'append remaining left[i..] to merged',
    'append remaining right[j..] to merged',
    'return merged',
  ],
  presets: [
    {
      id: 'interleaved',
      label: 'Interleaved',
      input: { left: [1, 4, 7], right: [2, 5, 6, 9] },
    },
    {
      id: 'disjoint',
      label: 'Disjoint ranges',
      input: { left: [1, 2, 3], right: [6, 8, 9] },
    },
    {
      id: 'duplicates',
      label: 'Duplicate ties',
      input: { left: [2, 5, 5], right: [2, 4, 5] },
    },
  ],
  generate(input) {
    const { left, right } = input;
    const steps: AnimationStep[] = [];
    const merged: number[] = [];
    const dividerIndex = left.length;
    const combined: (number | string)[] = [...left, '|', ...right];

    const buildStates = (
      i: number,
      j: number,
      pickedSide: 'left' | 'right' | 'tail-left' | 'tail-right' | null,
    ): TileState[] =>
      combined.map((_, idx) => {
        if (idx === dividerIndex) return 'muted';
        if (idx < dividerIndex) {
          if (idx < i) return 'muted';
          if (pickedSide === 'tail-left') return 'found';
          if (idx === i) return pickedSide === 'left' ? 'found' : 'compare';
          return 'idle';
        }
        const rIdx = idx - dividerIndex - 1;
        if (rIdx < j) return 'muted';
        if (pickedSide === 'tail-right') return 'found';
        if (rIdx === j) return pickedSide === 'right' ? 'found' : 'compare';
        return 'idle';
      });

    const buildPointers = (i: number, j: number, pickedSide: 'left' | 'right' | null): ArrayPointer[] => {
      const pointers: ArrayPointer[] = [];
      if (i < left.length) {
        pointers.push({ index: i, label: 'i', tone: pickedSide === 'left' ? 'mint' : 'sky' });
      }
      if (j < right.length) {
        pointers.push({
          index: dividerIndex + 1 + j,
          label: 'j',
          tone: pickedSide === 'right' ? 'mint' : 'peach',
        });
      }
      return pointers;
    };

    const formatMerged = () => (merged.length > 0 ? `[${merged.join(', ')}]` : '[]');

    let i = 0;
    let j = 0;

    steps.push({
      title: 'Place pointers at both fronts',
      caption: `Set i at the start of left [${left.join(', ')}] and j at the start of right [${right.join(', ')}]. The bar separates the two input lists.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: combined,
        states: buildStates(i, j, null),
        pointers: buildPointers(i, j, null),
        aux: [
          { label: 'Merged', value: formatMerged() },
          { label: 'Remaining', value: `${left.length + right.length}` },
        ],
      },
    });

    while (i < left.length && j < right.length) {
      const takeLeft = left[i] <= right[j];
      const chosen = takeLeft ? left[i] : right[j];
      const other = takeLeft ? right[j] : left[i];
      merged.push(chosen);

      steps.push({
        title: `Take ${chosen} from ${takeLeft ? 'left' : 'right'}`,
        caption: takeLeft
          ? `Compare left[${i}] (${chosen}) with right[${j}] (${other}). Since ${chosen} <= ${other}, append ${chosen} to merged and advance i.`
          : `Compare left[${i}] (${other}) with right[${j}] (${chosen}). Since ${chosen} < ${other}, append ${chosen} to merged and advance j.`,
        codeLine: takeLeft ? 3 : 4,
        scene: {
          kind: 'array',
          values: combined,
          states: buildStates(i, j, takeLeft ? 'left' : 'right'),
          pointers: buildPointers(i, j, takeLeft ? 'left' : 'right'),
          aux: [
            { label: 'Merged', value: formatMerged(), tone: 'good' },
            { label: 'Compare', value: `${left[i]} vs ${right[j]}`, tone: 'highlight' },
          ],
        },
      });

      if (takeLeft) {
        i += 1;
      } else {
        j += 1;
      }
    }

    if (i < left.length) {
      const tail = left.slice(i);
      const startI = i;
      merged.push(...tail);
      steps.push({
        title: `Flush remaining left [${tail.join(', ')}]`,
        caption: `The right list is empty, so every remaining tile in left (${tail.join(', ')}) is already sorted and appends directly.`,
        codeLine: 5,
        scene: {
          kind: 'array',
          values: combined,
          states: buildStates(startI, j, 'tail-left'),
          pointers: buildPointers(startI, j, 'left'),
          aux: [
            { label: 'Merged', value: formatMerged(), tone: 'good' },
            { label: 'Appended', value: `[${tail.join(', ')}]`, tone: 'highlight' },
          ],
        },
      });
    }

    if (j < right.length) {
      const tail = right.slice(j);
      const startJ = j;
      merged.push(...tail);
      steps.push({
        title: `Flush remaining right [${tail.join(', ')}]`,
        caption: `The left list is empty, so every remaining tile in right (${tail.join(', ')}) is already sorted and appends directly.`,
        codeLine: 6,
        scene: {
          kind: 'array',
          values: combined,
          states: buildStates(i, startJ, 'tail-right'),
          pointers: buildPointers(i, startJ, 'right'),
          aux: [
            { label: 'Merged', value: formatMerged(), tone: 'good' },
            { label: 'Appended', value: `[${tail.join(', ')}]`, tone: 'highlight' },
          ],
        },
      });
    }

    steps.push({
      title: `Merged ${merged.length} sorted tiles`,
      caption: `Both lists are exhausted. Every element was inspected once, producing the sorted output [${merged.join(', ')}].`,
      codeLine: 7,
      scene: {
        kind: 'array',
        values: merged,
        states: merged.map(() => 'found'),
        aux: [
          { label: 'Length', value: String(merged.length) },
          { label: 'Result', value: formatMerged(), tone: 'good' },
        ],
      },
    });

    return { steps, output: merged };
  },
};
