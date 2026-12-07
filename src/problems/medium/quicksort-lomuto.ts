import type { AnimationStep, ProblemDefinition, TileState } from '../../engine/types';

export interface QuicksortInput {
  numbers: number[];
}

export type QuicksortOutput = number[];

export const quicksortLomuto: ProblemDefinition<QuicksortInput, QuicksortOutput> = {
  slug: 'quicksort-lomuto',
  title: 'QuickSort Partition Dance',
  hook: 'Sweep a boundary pointer across the subarray so smaller values gather left of the pivot.',
  course: 'algorithms-dsa',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Pick the rightmost tile as the pivot and draw an imaginary chalk line at the left edge. As scanner j walks rightward, any tile at or below the pivot swaps across the chalk line and nudges the line forward. Dropping the pivot onto that line locks it into its final sorted home, splitting the remaining work into two smaller piles.',
  timeComplexity: 'O(n log n) avg',
  spaceComplexity: 'O(log n)',
  pseudocode: [
    'function quicksort(arr, lo, hi):',
    '  if lo >= hi: return',
    '  pivot = arr[hi]; i = lo',
    '  for j = lo to hi - 1:',
    '    if arr[j] <= pivot: swap(arr[i], arr[j]); i += 1',
    '  swap(arr[i], arr[hi])  // lock pivot at i',
    '  quicksort(arr, lo, i - 1); quicksort(arr, i + 1, hi)',
  ],
  presets: [
    {
      id: 'mixed-6',
      label: 'Mixed [8,3,7,1,5,4]',
      input: { numbers: [8, 3, 7, 1, 5, 4] },
    },
    {
      id: 'reverse-5',
      label: 'Reverse [9,7,5,3,1]',
      input: { numbers: [9, 7, 5, 3, 1] },
    },
    {
      id: 'sorted-5',
      label: 'Sorted [2,4,6,8,10]',
      input: { numbers: [2, 4, 6, 8, 10] },
    },
  ],
  generate(input) {
    const arr = [...input.numbers];
    const steps: AnimationStep[] = [];
    const locked = new Set<number>();
    let swaps = 0;

    const buildStates = (
      lo: number,
      hi: number,
      scanIdx: number | null,
      pivotIdx: number | null,
    ): TileState[] =>
      arr.map((_, idx) => {
        if (locked.has(idx)) return 'found';
        if (idx === pivotIdx) return 'compare';
        if (idx === scanIdx) return 'active';
        if (idx < lo || idx > hi) return 'muted';
        return 'idle';
      });

    steps.push({
      title: 'Unsorted array ready',
      caption: `Begin QuickSort on [${arr.join(', ')}]. Each partition locks one pivot into its exact final index.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: [...arr],
        states: arr.map(() => 'idle'),
        aux: [
          { label: 'Range', value: `[0..${arr.length - 1}]` },
          { label: 'Swaps', value: '0' },
        ],
      },
    });

    const sort = (lo: number, hi: number): void => {
      if (lo > hi) return;
      if (lo === hi) {
        locked.add(lo);
        return;
      }

      const pivot = arr[hi];
      let i = lo;

      steps.push({
        title: `Partition [${lo}..${hi}] around pivot ${pivot}`,
        caption: `Choose rightmost value ${pivot} at index ${hi} as pivot and place the <= boundary i at index ${lo}.`,
        codeLine: 3,
        scene: {
          kind: 'array',
          values: [...arr],
          states: buildStates(lo, hi, null, hi),
          pointers: [
            { index: i, label: 'i', tone: 'mint' },
            { index: hi, label: 'pivot', tone: 'peach' },
          ],
          aux: [
            { label: 'Range', value: `[${lo}..${hi}]` },
            { label: 'Pivot', value: String(pivot), tone: 'highlight' },
            { label: 'Swaps', value: String(swaps) },
          ],
        },
      });

      for (let j = lo; j < hi; j += 1) {
        const val = arr[j];
        if (val <= pivot) {
          if (i !== j) {
            [arr[i], arr[j]] = [arr[j], arr[i]];
            swaps += 1;
          }
          const placedAt = i;
          i += 1;

          steps.push({
            title: `${val} <= ${pivot}: move left of boundary`,
            caption:
              placedAt === j
                ? `${val} is already at boundary index ${placedAt}, so advance i to ${i}.`
                : `Swap ${val} into boundary index ${placedAt} and advance i to ${i}.`,
            codeLine: 5,
            scene: {
              kind: 'array',
              values: [...arr],
              states: buildStates(lo, hi, placedAt, hi),
              pointers: [
                { index: Math.min(i, hi), label: 'i', tone: 'mint' },
                { index: j, label: 'j', tone: 'sky' },
                { index: hi, label: 'pivot', tone: 'peach' },
              ],
              aux: [
                { label: 'Range', value: `[${lo}..${hi}]` },
                { label: 'Pivot', value: String(pivot) },
                { label: 'Swaps', value: String(swaps), tone: 'highlight' },
              ],
            },
          });
        } else {
          steps.push({
            title: `${val} > ${pivot}: leave on right side`,
            caption: `${val} at index ${j} exceeds pivot ${pivot}, so keep boundary i at ${i} and advance scanner j.`,
            codeLine: 4,
            scene: {
              kind: 'array',
              values: [...arr],
              states: buildStates(lo, hi, j, hi),
              pointers: [
                { index: i, label: 'i', tone: 'mint' },
                { index: j, label: 'j', tone: 'sky' },
                { index: hi, label: 'pivot', tone: 'peach' },
              ],
              aux: [
                { label: 'Range', value: `[${lo}..${hi}]` },
                { label: 'Pivot', value: String(pivot) },
                { label: 'Swaps', value: String(swaps) },
              ],
            },
          });
        }
      }

      if (i !== hi) {
        [arr[i], arr[hi]] = [arr[hi], arr[i]];
        swaps += 1;
      }
      locked.add(i);

      steps.push({
        title: `Lock pivot ${pivot} at index ${i}`,
        caption: `Swap pivot ${pivot} into boundary index ${i}. Everything to its left is <= ${pivot} and everything to its right is > ${pivot}.`,
        codeLine: 6,
        scene: {
          kind: 'array',
          values: [...arr],
          states: buildStates(lo, hi, null, null),
          pointers: [{ index: i, label: 'locked', tone: 'mint' }],
          aux: [
            { label: 'Locked', value: `arr[${i}] = ${pivot}`, tone: 'good' },
            { label: 'Swaps', value: String(swaps) },
          ],
        },
      });

      sort(lo, i - 1);
      sort(i + 1, hi);
    };

    sort(0, arr.length - 1);

    steps.push({
      title: 'Array completely sorted',
      caption: `All partitions finished in ${swaps} swap(s). Final sorted order: [${arr.join(', ')}].`,
      codeLine: 7,
      scene: {
        kind: 'array',
        values: [...arr],
        states: arr.map(() => 'found'),
        aux: [
          { label: 'Swaps', value: String(swaps), tone: 'good' },
          { label: 'Result', value: `[${arr.join(', ')}]`, tone: 'good' },
        ],
      },
    });

    return { steps, output: arr };
  },
};
