import type {
  AnimationStep,
  ArrayPointer,
  AuxItem,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface MergeSortInput {
  nums: number[];
}

export interface MergeSortOutput {
  sorted: number[];
  merges: number;
}

const PSEUDOCODE = [
  'function mergeSort(A, lo, hi):',
  '  if lo >= hi: return',
  '  mid = floor((lo + hi) / 2)',
  '  mergeSort(A, lo, mid)',
  '  mergeSort(A, mid + 1, hi)',
  '  merge sorted halves A[lo..mid] and A[mid+1..hi]',
  '  copy merged buffer back into A[lo..hi]',
];

function makeStates(
  len: number,
  lo: number,
  mid: number,
  hi: number,
  leftIdx?: number,
  rightIdx?: number,
  settledRange?: [number, number],
): TileState[] {
  return Array.from({ length: len }, (_, idx): TileState => {
    if (settledRange && idx >= settledRange[0] && idx <= settledRange[1]) {
      return 'found';
    }
    if (idx === leftIdx || idx === rightIdx) return 'compare';
    if (idx < lo || idx > hi) return 'muted';
    if (idx <= mid) return 'active';
    return 'idle';
  });
}

export const mergeSortSplit: ProblemDefinition<MergeSortInput, MergeSortOutput> = {
  slug: 'merge-sort-split',
  title: 'Merge Sort Divide & Conquer',
  hook: 'Split an array in half until single items remain, then zip sorted halves back together in order.',
  course: 'algorithms-dsa',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Imagine sorting a messy deck of cards by repeatedly splitting it in two until every pile has just one card, which is already sorted. ' +
    'Then pair up neighboring piles and repeatedly pick the smaller top card into a fresh pile. ' +
    'Because each half is already ordered, merging takes a single linear scan and guarantees O(n log n) time even on reversed input.',
  timeComplexity: 'O(n log n)',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'classic',
      label: 'Unsorted (6 items)',
      input: { nums: [38, 27, 43, 3, 9, 82] },
    },
    {
      id: 'reverse',
      label: 'Reverse order (5 items)',
      input: { nums: [50, 40, 30, 20, 10] },
    },
    {
      id: 'duplicates',
      label: 'With duplicates (6 items)',
      input: { nums: [12, 4, 12, 1, 4, 7] },
    },
  ],
  generate(input) {
    const arr = [...input.nums];
    const steps: AnimationStep[] = [];
    let merges = 0;
    let comparisons = 0;

    steps.push({
      title: 'Start with unsorted array',
      caption: `We will recursively split [${arr.join(', ')}] into halves and merge them back in ascending order.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: [...arr],
        states: arr.map(() => 'idle'),
        aux: [
          { label: 'Merges', value: '0' },
          { label: 'Comparisons', value: '0' },
        ],
      },
    });

    function sort(lo: number, hi: number): void {
      if (lo >= hi) return;
      const mid = Math.floor((lo + hi) / 2);

      steps.push({
        title: `Split range [${lo}..${hi}]`,
        caption: `Divide into left half [${lo}..${mid}] (${arr.slice(lo, mid + 1).join(', ')}) and right half [${mid + 1}..${hi}] (${arr.slice(mid + 1, hi + 1).join(', ')}).`,
        codeLine: 3,
        scene: {
          kind: 'array',
          values: [...arr],
          states: makeStates(arr.length, lo, mid, hi),
          pointers: [
            { index: lo, label: 'lo', tone: 'sky' },
            { index: mid, label: 'mid', tone: 'lemon' },
            { index: hi, label: 'hi', tone: 'peach' },
          ],
          aux: [
            { label: 'Range', value: `[${lo}..${hi}]`, tone: 'highlight' },
            { label: 'Merges', value: String(merges) },
            { label: 'Comparisons', value: String(comparisons) },
          ],
        },
      });

      sort(lo, mid);
      sort(mid + 1, hi);

      const buffer: number[] = [];
      let i = lo;
      let j = mid + 1;

      while (i <= mid && j <= hi) {
        comparisons += 1;
        const takeLeft = arr[i] <= arr[j];
        const picked = takeLeft ? arr[i] : arr[j];
        buffer.push(picked);

        const pointers: ArrayPointer[] = [
          { index: i, label: 'L', tone: 'sky' },
          { index: j, label: 'R', tone: 'peach' },
        ];
        const aux: AuxItem[] = [
          { label: 'Buffer', value: `[${buffer.join(', ')}]`, tone: 'highlight' },
          { label: 'Merges', value: String(merges) },
          { label: 'Comparisons', value: String(comparisons) },
        ];

        steps.push({
          title: `Compare ${arr[i]} and ${arr[j]}`,
          caption: takeLeft
            ? `${arr[i]} <= ${arr[j]}, so append ${arr[i]} from the left half into the merge buffer.`
            : `${arr[j]} < ${arr[i]}, so append ${arr[j]} from the right half into the merge buffer.`,
          codeLine: 6,
          scene: {
            kind: 'array',
            values: [...arr],
            states: makeStates(arr.length, lo, mid, hi, i, j),
            pointers,
            aux,
          },
        });

        if (takeLeft) {
          i += 1;
        } else {
          j += 1;
        }
      }

      while (i <= mid) {
        buffer.push(arr[i]);
        i += 1;
      }
      while (j <= hi) {
        buffer.push(arr[j]);
        j += 1;
      }

      for (let k = 0; k < buffer.length; k += 1) {
        arr[lo + k] = buffer[k];
      }
      merges += 1;

      steps.push({
        title: `Write merged [${lo}..${hi}]`,
        caption: `Copy buffer [${buffer.join(', ')}] back into indices ${lo}..${hi}. This subarray is now sorted.`,
        codeLine: 7,
        scene: {
          kind: 'array',
          values: [...arr],
          states: makeStates(arr.length, lo, mid, hi, undefined, undefined, [lo, hi]),
          pointers: [
            { index: lo, label: 'lo', tone: 'mint' },
            { index: hi, label: 'hi', tone: 'mint' },
          ],
          aux: [
            { label: 'Merged', value: `[${buffer.join(', ')}]`, tone: 'good' },
            { label: 'Merges', value: String(merges) },
            { label: 'Comparisons', value: String(comparisons) },
          ],
        },
      });
    }

    sort(0, arr.length - 1);

    steps.push({
      title: 'Array completely sorted',
      caption: `Finished sorting [${arr.join(', ')}] using ${merges} merge passes and ${comparisons} comparisons.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: [...arr],
        states: arr.map(() => 'found'),
        aux: [
          { label: 'Result', value: `[${arr.join(', ')}]`, tone: 'good' },
          { label: 'Merges', value: String(merges) },
          { label: 'Comparisons', value: String(comparisons) },
        ],
      },
    });

    return {
      steps,
      output: { sorted: arr, merges },
    };
  },
};
