import type {
  AnimationStep,
  ArrayPointer,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface RadixSortInput {
  values: number[];
}

export interface RadixSortOutput {
  sorted: number[];
  passes: number;
  passSnapshots: number[][];
}

function placeLabel(exp: number): string {
  if (exp === 1) return '1s';
  if (exp === 10) return '10s';
  if (exp === 100) return '100s';
  return `${exp}s`;
}

export const radixSortDigits: ProblemDefinition<RadixSortInput, RadixSortOutput> = {
  slug: 'radix-sort-digits',
  title: 'Radix Sort Digit Passes',
  hook: 'Sort integers from rightmost digit to leftmost using stable 0–9 buckets that never compare two numbers directly.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Imagine sorting numbered raffle stubs on a tabletop with ten cups labeled 0 through 9. First sort by the ones digit, pour the cups out from 0 to 9, then sort by the tens digit, and keep climbing left. Because each cup pours out in the exact order items dropped in, any tie on a higher digit remembers the sorted order from lower digits.',
  timeComplexity: 'O(d * (n + 10))',
  spaceComplexity: 'O(n + 10)',
  pseudocode: [
    'passes ← digitCount(max(arr))',
    'for exp = 1, 10, 100, ... across passes:',
    '  buckets ← 10 empty trays (0..9)',
    '  for each x in arr:',
    '    buckets[(x / exp) mod 10].push(x)',
    '  arr ← concat buckets[0..9] in order',
    'return arr',
  ],
  presets: [
    {
      id: 'three-digit-mix',
      label: '3-Digit Mix (6 items)',
      input: { values: [170, 45, 75, 90, 2, 802] },
    },
    {
      id: 'stable-tie-break',
      label: 'Stable Tie-Break (2 digits)',
      input: { values: [53, 28, 13, 48, 33, 18] },
    },
    {
      id: 'shared-ones',
      label: 'Identical Ones Digit',
      input: { values: [45, 15, 35, 25] },
    },
  ],
  generate(input) {
    let arr = [...input.values];
    const maxVal = arr.length > 0 ? Math.max(...arr) : 0;
    const passes = Math.max(1, String(maxVal).length);
    const passSnapshots: number[][] = [];
    const steps: AnimationStep[] = [];

    steps.push({
      title: `Count ${passes} Digit Pass${passes === 1 ? '' : 'es'}`,
      caption: `The largest key is ${maxVal} (${passes} digits), so LSD radix sort runs ${passes} bucket sweep${
        passes === 1 ? '' : 's'
      } starting from the ones place.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: [...arr],
        states: arr.map(() => 'idle'),
        aux: [
          { label: 'Max Key', value: String(maxVal) },
          { label: 'Passes', value: String(passes), tone: 'highlight' },
          { label: 'Base', value: '10 (0–9)' },
        ],
      },
    });

    for (let pass = 0; pass < passes; pass++) {
      const exp = 10 ** pass;
      const place = placeLabel(exp);
      const buckets: number[][] = Array.from({ length: 10 }, () => []);
      const digits = arr.map((v) => Math.floor(v / exp) % 10);

      for (let i = 0; i < arr.length; i++) {
        buckets[digits[i]].push(arr[i]);
      }

      const bucketSummary = buckets
        .map((b, d) => (b.length > 0 ? `${d}:[${b.join(',')}]` : ''))
        .filter(Boolean)
        .join(' ');

      steps.push({
        title: `Pass ${pass + 1}: Bucket by ${place} Digit`,
        caption: `Divide by ${exp} mod 10 to read each item's ${place} digit. Drop items into buckets 0–9 left-to-right so earlier order survives ties.`,
        codeLine: 5,
        scene: {
          kind: 'array',
          values: [...arr],
          states: arr.map(() => 'compare'),
          pointers: digits.map((d, idx) => ({
            index: idx,
            label: `d:${d}`,
            tone: 'sky',
          })),
          aux: [
            { label: 'Pass', value: `${pass + 1}/${passes} (${place})`, tone: 'highlight' },
            { label: 'Buckets', value: bucketSummary },
          ],
        },
      });

      const pouring: (number | string)[] = Array(arr.length).fill('·');
      let cursor = 0;

      for (let d = 0; d < 10; d++) {
        const group = buckets[d];
        if (group.length === 0) continue;

        const start = cursor;
        for (const val of group) {
          pouring[cursor++] = val;
        }
        const end = cursor - 1;

        const states: TileState[] = pouring.map((_, idx) => {
          if (idx < start) return 'found';
          if (idx <= end) return 'active';
          return 'muted';
        });

        const pointers: ArrayPointer[] = [];
        for (let idx = start; idx <= end; idx++) {
          pointers.push({
            index: idx,
            label: `b:${d}`,
            tone: group.length > 1 ? 'peach' : 'mint',
          });
        }

        steps.push({
          title: `Pour Bucket ${d} (${place} place)`,
          caption:
            group.length > 1
              ? `Bucket ${d} holds [${group.join(', ')}]; pour them together in arrival order so lower-digit sorting stays intact.`
              : `Bucket ${d} holds ${group[0]}; slide it into slot [${start}].`,
          codeLine: 6,
          scene: {
            kind: 'array',
            values: [...pouring],
            states,
            pointers,
            aux: [
              { label: 'Bucket', value: `${d} → [${group.join(', ')}]`, tone: 'highlight' },
              { label: 'Placed', value: `${cursor}/${arr.length}` },
            ],
          },
        });
      }

      arr = buckets.flat();
      passSnapshots.push([...arr]);

      steps.push({
        title: `Finish ${place} Pass`,
        caption: `Array is now sorted by its trailing ${pass + 1} digit${
          pass === 0 ? '' : 's'
        }: [${arr.join(', ')}].`,
        codeLine: 2,
        scene: {
          kind: 'array',
          values: [...arr],
          states: arr.map(() => 'found'),
          aux: [
            { label: `After ${place}`, value: `[${arr.join(', ')}]`, tone: 'good' },
            { label: 'Tie Order', value: 'Preserved' },
          ],
        },
      });
    }

    steps.push({
      title: 'Radix Sort Complete',
      caption: `All ${passes} digit passes finished without a single pairwise number comparison. Sorted: [${arr.join(', ')}].`,
      codeLine: 7,
      scene: {
        kind: 'array',
        values: [...arr],
        states: arr.map(() => 'found'),
        aux: [
          { label: 'Sorted', value: `[${arr.join(', ')}]`, tone: 'good' },
          { label: 'Passes', value: String(passes), tone: 'good' },
        ],
      },
    });

    return {
      steps,
      output: { sorted: arr, passes, passSnapshots },
    };
  },
};
