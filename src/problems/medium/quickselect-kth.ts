import type { AnimationStep, ArrayPointer, AuxItem, ProblemDefinition, TileState } from '../../engine/types';

export interface QuickselectInput {
  numbers: number[];
  k: number;
}

export interface QuickselectOutput {
  value: number;
  index: number;
  partitions: number;
  comparisons: number;
}

const PSEUDOCODE = [
  'target = k - 1; lo = 0; hi = arr.length - 1',
  'while lo <= hi:',
  '  pivot = arr[hi]; i = lo',
  '  for j = lo to hi - 1:',
  '    if arr[j] <= pivot: swap(arr[i], arr[j]); i += 1',
  '  swap(arr[i], arr[hi])  // pivot lands at final rank i',
  '  if i == target: return arr[i]',
  '  if target < i: hi = i - 1 else: lo = i + 1',
];

export const quickselectKth: ProblemDefinition<QuickselectInput, QuickselectOutput> = {
  slug: 'quickselect-kth',
  title: 'Quickselect K-th Element',
  hook: 'Partition around a pivot and throw away the half that cannot hold rank k, finding the k-th smallest item without sorting everything.',
  course: 'algorithms-dsa',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Full QuickSort recurses into both halves after locking a pivot at its final sorted index i. Quickselect only cares about slot k - 1: once pivot lands at i, compare i with k - 1 and discard the entire half on the wrong side. Shrinking the active window geometrically keeps average work linear.',
  timeComplexity: 'O(n) avg',
  spaceComplexity: 'O(1)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'narrow-both-sides',
      label: 'k=3 in [7,10,4,3,20,15]',
      input: { numbers: [7, 10, 4, 3, 20, 15], k: 3 },
    },
    {
      id: 'kth-largest-single',
      label: 'k=5 in [12,5,8,19,3,11]',
      input: { numbers: [12, 5, 8, 19, 3, 11], k: 5 },
    },
    {
      id: 'first-partition-hit',
      label: 'k=3 Direct Hit [9,2,7,1,5]',
      input: { numbers: [9, 2, 7, 1, 5], k: 3 },
    },
  ],
  generate(input) {
    const arr = [...input.numbers];
    const k = input.k;
    const target = k - 1;
    const steps: AnimationStep[] = [];
    let lo = 0;
    let hi = arr.length - 1;
    let partitions = 0;
    let comparisons = 0;

    const buildStates = (
      winLo: number,
      winHi: number,
      scanIdx: number | null,
      pivotIdx: number | null,
      foundIdx: number | null = null,
    ): TileState[] =>
      arr.map((_, idx) => {
        if (idx === foundIdx) return 'found';
        if (idx === pivotIdx) return 'compare';
        if (idx === scanIdx) return 'active';
        if (idx < winLo || idx > winHi) return 'muted';
        return 'idle';
      });

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      states: TileState[],
      pointers: ArrayPointer[],
      aux: AuxItem[],
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: { kind: 'array', values: [...arr], states, pointers, aux },
      });
    };

    pushStep(
      `Find ${k}-th smallest (target index ${target})`,
      `Search [${arr.join(', ')}] for the value that belongs at sorted index ${target} without fully sorting the array.`,
      1,
      buildStates(lo, hi, null, null),
      [{ index: target, label: `k=${k}`, tone: 'lemon' }],
      [{ label: 'Target', value: `k=${k} (idx ${target})`, tone: 'highlight' }, { label: 'Window', value: `[${lo}..${hi}]` }],
    );

    while (lo <= hi) {
      if (lo === hi) {
        partitions += 1;
        pushStep(
          `Single candidate left: arr[${lo}] = ${arr[lo]}`,
          `Only index ${lo} remains inside the active window, so ${arr[lo]} must sit at target rank ${target}.`,
          7,
          buildStates(lo, hi, null, null, lo),
          [{ index: lo, label: `k=${k}`, tone: 'mint' }],
          [{ label: 'Found', value: String(arr[lo]), tone: 'good' }, { label: 'Partitions', value: String(partitions) }, { label: 'Comps', value: String(comparisons) }],
        );
        return { steps, output: { value: arr[lo], index: lo, partitions, comparisons } };
      }

      partitions += 1;
      const pivot = arr[hi];
      let i = lo;

      pushStep(
        `Partition [${lo}..${hi}] around pivot ${pivot}`,
        `Pick rightmost value ${pivot} at index ${hi} as pivot and park partition wall i at ${lo}.`,
        3,
        buildStates(lo, hi, null, hi),
        [
          { index: target, label: `k=${k}`, tone: 'lemon' },
          { index: i, label: 'i', tone: 'mint' },
          { index: hi, label: 'piv', tone: 'peach' },
        ],
        [{ label: 'Window', value: `[${lo}..${hi}]` }, { label: 'Pivot', value: String(pivot), tone: 'highlight' }, { label: 'Comps', value: String(comparisons) }],
      );

      for (let j = lo; j < hi; j += 1) {
        comparisons += 1;
        const val = arr[j];
        if (val <= pivot) {
          if (i !== j) [arr[i], arr[j]] = [arr[j], arr[i]];
          const placedAt = i;
          i += 1;
          pushStep(
            `${val} <= ${pivot}: pull across wall`,
            placedAt === j
              ? `${val} is already left of wall i at ${placedAt}; advance wall i to ${i}.`
              : `Swap ${val} into index ${placedAt} so values <= ${pivot} stay left, then advance wall i to ${i}.`,
            5,
            buildStates(lo, hi, placedAt, hi),
            [
              { index: target, label: `k=${k}`, tone: 'lemon' },
              { index: Math.min(i, hi), label: 'i', tone: 'mint' },
              { index: j, label: 'j', tone: 'sky' },
              { index: hi, label: 'piv', tone: 'peach' },
            ],
            [{ label: 'Window', value: `[${lo}..${hi}]` }, { label: 'Pivot', value: String(pivot) }, { label: 'Comps', value: String(comparisons), tone: 'highlight' }],
          );
        } else {
          pushStep(
            `${val} > ${pivot}: keep right of wall`,
            `${val} exceeds pivot ${pivot}, so leave wall i at ${i} and slide scanner j onward.`,
            4,
            buildStates(lo, hi, j, hi),
            [
              { index: target, label: `k=${k}`, tone: 'lemon' },
              { index: i, label: 'i', tone: 'mint' },
              { index: j, label: 'j', tone: 'sky' },
              { index: hi, label: 'piv', tone: 'peach' },
            ],
            [{ label: 'Window', value: `[${lo}..${hi}]` }, { label: 'Pivot', value: String(pivot) }, { label: 'Comps', value: String(comparisons) }],
          );
        }
      }

      if (i !== hi) [arr[i], arr[hi]] = [arr[hi], arr[i]];

      if (i === target) {
        pushStep(
          `Pivot ${pivot} lands at target index ${i}!`,
          `Swap pivot ${pivot} into wall index ${i}. Since i == ${target}, ${pivot} is guaranteed to be the ${k}-th smallest element—no more sorting needed.`,
          7,
          buildStates(lo, hi, null, null, i),
          [{ index: i, label: `k=${k}`, tone: 'mint' }],
          [{ label: 'Found', value: String(arr[i]), tone: 'good' }, { label: 'Partitions', value: String(partitions) }, { label: 'Comps', value: String(comparisons) }],
        );
        return { steps, output: { value: arr[i], index: i, partitions, comparisons } };
      }

      if (target < i) {
        hi = i - 1;
        pushStep(
          `Pivot ${pivot} at ${i} > ${target}: discard right half`,
          `Target index ${target} lies strictly left of locked pivot ${pivot} (${i}), so mute [${i}..${arr.length - 1}] forever and narrow to [${lo}..${hi}].`,
          8,
          buildStates(lo, hi, null, null),
          [
            { index: target, label: `k=${k}`, tone: 'lemon' },
            { index: i, label: 'piv', tone: 'peach' },
          ],
          [{ label: 'Next Window', value: `[${lo}..${hi}]`, tone: 'highlight' }, { label: 'Dropped', value: `>= idx ${i}` }, { label: 'Comps', value: String(comparisons) }],
        );
      } else {
        lo = i + 1;
        pushStep(
          `Pivot ${pivot} at ${i} < ${target}: discard left half`,
          `Target index ${target} lies strictly right of locked pivot ${pivot} (${i}), so mute [0..${i}] forever and narrow to [${lo}..${hi}].`,
          8,
          buildStates(lo, hi, null, null),
          [
            { index: target, label: `k=${k}`, tone: 'lemon' },
            { index: i, label: 'piv', tone: 'peach' },
          ],
          [{ label: 'Next Window', value: `[${lo}..${hi}]`, tone: 'highlight' }, { label: 'Dropped', value: `<= idx ${i}` }, { label: 'Comps', value: String(comparisons) }],
        );
      }
    }

    return { steps, output: { value: arr[target], index: target, partitions, comparisons } };
  },
};
