import type { AnimationStep, ProblemDefinition, TileState } from '../../engine/types';

export interface BinarySearchInput {
  numbers: number[];
  target: number;
}

export type BinarySearchOutput = number;

export const binarySearchBounds: ProblemDefinition<BinarySearchInput, BinarySearchOutput> = {
  slug: 'binary-search-bounds',
  title: 'Binary Search Half-Cut',
  hook: 'Slice the sorted shelf in half on every guess instead of reading tile by tile.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'In a sorted row, the middle tile splits the shelf into two halves you can trust. If the middle value is smaller than the target, the entire left half is too small too, so you toss it in one stroke. Halving the search window each round finishes in logarithmic steps.',
  timeComplexity: 'O(log n)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'lo = 0, hi = numbers.length - 1',
    'while lo <= hi:',
    '  mid = floor((lo + hi) / 2)',
    '  if numbers[mid] == target: return mid',
    '  if numbers[mid] < target: lo = mid + 1',
    '  else: hi = mid - 1',
    'return -1',
  ],
  presets: [
    {
      id: 'found-right',
      label: 'Find 23',
      input: { numbers: [3, 7, 11, 16, 19, 23, 29, 34, 41], target: 23 },
    },
    {
      id: 'found-edge',
      label: 'First tile (3)',
      input: { numbers: [3, 8, 12, 18, 25, 31, 40], target: 3 },
    },
    {
      id: 'missing',
      label: 'Missing 14',
      input: { numbers: [2, 6, 10, 15, 21, 28, 35], target: 14 },
    },
  ],
  generate(input) {
    const { numbers, target } = input;
    const steps: AnimationStep[] = [];
    let lo = 0;
    let hi = numbers.length - 1;

    const buildStates = (
      low: number,
      high: number,
      mid: number | null,
      mode: 'search' | 'found' | 'missing',
    ): TileState[] =>
      numbers.map((_, idx) => {
        if (mode === 'missing') return 'muted';
        if (idx < low || idx > high) return 'muted';
        if (mid !== null && idx === mid) {
          return mode === 'found' ? 'found' : 'active';
        }
        return 'idle';
      });

    steps.push({
      title: 'Frame the whole sorted shelf',
      caption: `Set lo = 0 and hi = ${hi}. Every tile inside [${lo}..${hi}] is still a live candidate for ${target}.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: numbers,
        states: buildStates(lo, hi, null, 'search'),
        pointers: [
          { index: lo, label: 'lo', tone: 'sky' },
          { index: hi, label: 'hi', tone: 'peach' },
        ],
        aux: [
          { label: 'Target', value: String(target), tone: 'highlight' },
          { label: 'Window', value: `[${lo}..${hi}] (${hi - lo + 1} tiles)` },
        ],
      },
    });

    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      const val = numbers[mid];

      if (val === target) {
        steps.push({
          title: `Hit at mid = ${mid} (${val})`,
          caption: `The middle tile ${val} equals ${target}. Return index ${mid} right away.`,
          codeLine: 4,
          scene: {
            kind: 'array',
            values: numbers,
            states: buildStates(lo, hi, mid, 'found'),
            pointers: [{ index: mid, label: 'mid', tone: 'mint' }],
            aux: [
              { label: 'Target', value: String(target) },
              { label: 'Result', value: `index ${mid}`, tone: 'good' },
            ],
          },
        });
        return { steps, output: mid };
      }

      if (val < target) {
        steps.push({
          title: `mid = ${mid} (${val}) is too small`,
          caption: `${val} < ${target}, so everything at or left of index ${mid} is also too small. Drop [${lo}..${mid}] and slide lo to ${mid + 1}.`,
          codeLine: 5,
          scene: {
            kind: 'array',
            values: numbers,
            states: buildStates(lo, hi, mid, 'search'),
            pointers: [
              { index: lo, label: 'lo', tone: 'sky' },
              { index: mid, label: 'mid', tone: 'lemon' },
              { index: hi, label: 'hi', tone: 'peach' },
            ],
            aux: [
              { label: 'Target', value: String(target) },
              { label: 'Check', value: `${val} < ${target} -> go right`, tone: 'highlight' },
            ],
          },
        });
        lo = mid + 1;
      } else {
        steps.push({
          title: `mid = ${mid} (${val}) is too large`,
          caption: `${val} > ${target}, so everything at or right of index ${mid} is also too large. Drop [${mid}..${hi}] and pull hi to ${mid - 1}.`,
          codeLine: 6,
          scene: {
            kind: 'array',
            values: numbers,
            states: buildStates(lo, hi, mid, 'search'),
            pointers: [
              { index: lo, label: 'lo', tone: 'sky' },
              { index: mid, label: 'mid', tone: 'lemon' },
              { index: hi, label: 'hi', tone: 'peach' },
            ],
            aux: [
              { label: 'Target', value: String(target) },
              { label: 'Check', value: `${val} > ${target} -> go left`, tone: 'highlight' },
            ],
          },
        });
        hi = mid - 1;
      }
    }

    steps.push({
      title: 'Window closed — target not on shelf',
      caption: `lo (${lo}) passed hi (${hi}), leaving zero tiles to inspect. ${target} is missing, so return -1.`,
      codeLine: 7,
      scene: {
        kind: 'array',
        values: numbers,
        states: buildStates(lo, hi, null, 'missing'),
        aux: [
          { label: 'Target', value: String(target) },
          { label: 'Result', value: '-1' },
        ],
      },
    });

    return { steps, output: -1 };
  },
};
