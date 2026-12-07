import type {
  AnimationStep,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface CountingSortInput {
  values: number[];
  maxVal: number;
}

export interface CountingSortOutput {
  counts: number[];
  sorted: number[];
}

function formatBuckets(counts: number[]): string[] {
  return counts.map((count, val) => `${val}: ${count}`);
}

export const countingSortBuckets: ProblemDefinition<
  CountingSortInput,
  CountingSortOutput
> = {
  slug: 'counting-sort-buckets',
  title: 'Counting Sort Tally Buckets',
  hook: 'Sort small integers without comparing pairs by tallying each value into its own numbered bucket.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Imagine sorting a stack of numbered raffle tickets from 0 to k by dropping each ticket into a matching labeled cup. Once every ticket is tallied, you simply walk the cups from 0 up to k and pour out each number as many times as its tally says. Skipping pairwise comparisons lets counting sort run in linear O(n + k) time whenever the key range k is small.',
  timeComplexity: 'O(n + k)',
  spaceComplexity: 'O(k)',
  pseudocode: [
    'counts ← array of (maxVal + 1) zeros',
    'for each v in input:',
    '  counts[v] ← counts[v] + 1',
    'sorted ← empty list',
    'for v from 0 to maxVal:',
    '  append v to sorted counts[v] times',
    'return sorted',
  ],
  presets: [
    {
      id: 'many-duplicates',
      label: 'Repeated Keys (0..5)',
      input: { values: [4, 2, 2, 5, 1, 2, 0, 4], maxVal: 5 },
    },
    {
      id: 'sparse-buckets',
      label: 'Empty Middle Buckets',
      input: { values: [5, 0, 5, 1, 0], maxVal: 5 },
    },
    {
      id: 'reverse-order',
      label: 'Reverse Order (0..4)',
      input: { values: [4, 3, 2, 1, 0], maxVal: 4 },
    },
  ],
  generate(input) {
    const k = input.maxVal + 1;
    const counts = Array<number>(k).fill(0);
    const sorted: number[] = [];
    const steps: AnimationStep[] = [];

    steps.push({
      title: 'Create Zeroed Tally Buckets',
      caption: `Prepare ${k} buckets for keys 0 through ${input.maxVal}. Input to tally: [${input.values.join(', ')}].`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: formatBuckets(counts),
        states: Array<TileState>(k).fill('idle'),
        aux: [
          { label: 'Phase', value: 'Setup' },
          { label: 'Input Size', value: String(input.values.length) },
          { label: 'Sorted', value: '[]' },
        ],
      },
    });

    for (let i = 0; i < input.values.length; i++) {
      const v = input.values[i];
      counts[v] += 1;

      const states: TileState[] = counts.map((c, idx) => {
        if (idx === v) return 'active';
        return c > 0 ? 'compare' : 'idle';
      });

      steps.push({
        title: `Tally Value ${v} into Bucket ${v}`,
        caption: `Read input[${i}] = ${v} and increment bucket ${v} to ${counts[v]}.`,
        codeLine: 3,
        scene: {
          kind: 'array',
          values: formatBuckets(counts),
          states,
          pointers: [{ index: v, label: `+1 (${v})`, tone: 'sky' }],
          aux: [
            { label: 'Phase', value: '1. Tally' },
            { label: 'Reading', value: `input[${i}] = ${v}`, tone: 'highlight' },
            { label: 'Remaining', value: String(input.values.length - 1 - i) },
          ],
        },
      });
    }

    steps.push({
      title: 'Tally Phase Complete',
      caption: `Every input item is counted. Now sweep buckets 0 to ${input.maxVal} in order to build the sorted list.`,
      codeLine: 4,
      scene: {
        kind: 'array',
        values: formatBuckets(counts),
        states: counts.map((c) => (c > 0 ? 'compare' : 'muted')),
        aux: [
          { label: 'Phase', value: '2. Emit', tone: 'highlight' },
          { label: 'Sorted', value: '[]' },
        ],
      },
    });

    for (let v = 0; v < k; v++) {
      const count = counts[v];
      if (count === 0) {
        const states: TileState[] = counts.map((_, idx) => {
          if (idx < v) return 'found';
          if (idx === v) return 'muted';
          return counts[idx] > 0 ? 'compare' : 'idle';
        });

        steps.push({
          title: `Skip Empty Bucket ${v}`,
          caption: `Bucket ${v} has tally 0, so emit nothing and move to the next bucket.`,
          codeLine: 5,
          scene: {
            kind: 'array',
            values: formatBuckets(counts),
            states,
            pointers: [{ index: v, label: 'skip', tone: 'peach' }],
            aux: [
              { label: 'Phase', value: '2. Emit' },
              { label: 'Bucket', value: `${v} (empty)` },
              { label: 'Sorted', value: `[${sorted.join(', ')}]` },
            ],
          },
        });
        continue;
      }

      for (let rep = 0; rep < count; rep++) {
        sorted.push(v);
      }

      const states: TileState[] = counts.map((_, idx) => {
        if (idx < v) return 'found';
        if (idx === v) return 'active';
        return counts[idx] > 0 ? 'compare' : 'idle';
      });

      steps.push({
        title: `Emit ${v} (${count}×)`,
        caption: `Bucket ${v} holds ${count}, so append ${count} cop${
          count === 1 ? 'y' : 'ies'
        } of ${v} to the sorted output.`,
        codeLine: 6,
        scene: {
          kind: 'array',
          values: formatBuckets(counts),
          states,
          pointers: [{ index: v, label: `emit ×${count}`, tone: 'mint' }],
          aux: [
            { label: 'Phase', value: '2. Emit' },
            { label: 'Emitted', value: `${v} × ${count}`, tone: 'good' },
            { label: 'Sorted', value: `[${sorted.join(', ')}]`, tone: 'highlight' },
          ],
        },
      });
    }

    steps.push({
      title: 'Sorted Output Ready',
      caption: `All ${k} buckets drained in ascending order. Result: [${sorted.join(', ')}].`,
      codeLine: 7,
      scene: {
        kind: 'array',
        values: formatBuckets(counts),
        states: counts.map((c) => (c > 0 ? 'found' : 'muted')),
        aux: [
          { label: 'Sorted', value: `[${sorted.join(', ')}]`, tone: 'good' },
          { label: 'Comparisons', value: '0', tone: 'good' },
        ],
      },
    });

    return {
      steps,
      output: { counts, sorted },
    };
  },
};
