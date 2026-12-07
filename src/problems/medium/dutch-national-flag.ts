import type {
  AnimationStep,
  ArrayPointer,
  AuxItem,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface DutchFlagInput {
  values: number[];
}

export interface DutchFlagOutput {
  sorted: number[];
  swaps: number;
}

const PSEUDOCODE = [
  'low = 0; mid = 0; high = n - 1',
  'while mid <= high:',
  '  if a[mid] == 0: swap(a[low], a[mid]); low++; mid++',
  '  else if a[mid] == 1: mid++',
  '  else: swap(a[mid], a[high]); high--',
  'return a',
];

function makeStates(
  n: number,
  low: number,
  mid: number,
  high: number,
  compareIndices: number[] = [],
  finished = false,
): TileState[] {
  if (finished) return Array(n).fill('found');
  const compareSet = new Set(compareIndices);
  return Array.from({ length: n }, (_, i) => {
    if (compareSet.has(i)) return 'compare';
    if (i === mid && mid <= high) return 'active';
    if (i < low || i > high) return 'found';
    if (i < mid) return 'muted';
    return 'idle';
  });
}

function makePointers(low: number, mid: number, high: number, n: number): ArrayPointer[] {
  const ptrs: ArrayPointer[] = [];
  if (low >= 0 && low < n) ptrs.push({ index: low, label: 'low', tone: 'mint' });
  if (mid >= 0 && mid < n) ptrs.push({ index: mid, label: 'mid', tone: 'sky' });
  if (high >= 0 && high < n) ptrs.push({ index: high, label: 'high', tone: 'peach' });
  return ptrs;
}

export const dutchNationalFlag: ProblemDefinition<DutchFlagInput, DutchFlagOutput> = {
  slug: 'dutch-national-flag',
  title: 'Three-Color Partition (Dutch Flag)',
  hook: 'Sort an array of 0s, 1s, and 2s in a single pass using three boundary pointers and zero extra memory.',
  course: 'algorithms-dsa',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Keep four zones on one line: settled 0s on the left, settled 1s next to them, an unknown middle strip, and settled 2s on the right. Each step inspects the front of the unknown strip and tosses a 0 left, leaves a 1 in place, or tosses a 2 right without advancing mid until the swapped-in value is checked.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(1)',
  pseudocode: PSEUDOCODE,
  presets: [
    { id: 'mixed', label: 'Mixed [2, 0, 2, 1, 1, 0]', input: { values: [2, 0, 2, 1, 1, 0] } },
    { id: 'reverse', label: 'Reversed [2, 2, 1, 1, 0, 0]', input: { values: [2, 2, 1, 1, 0, 0] } },
    {
      id: 'tricky-swap',
      label: 'Re-check after 2 [1, 2, 0, 2, 0, 1]',
      input: { values: [1, 2, 0, 2, 0, 1] },
    },
  ],
  generate(input) {
    const arr = [...input.values];
    const n = arr.length;
    let low = 0;
    let mid = 0;
    let high = n - 1;
    let swaps = 0;
    const steps: AnimationStep[] = [];

    const makeAux = (action: string, tone: AuxItem['tone'] = 'default'): AuxItem[] => [
      { label: 'low', value: String(low) },
      { label: 'mid', value: String(mid), tone: 'highlight' },
      { label: 'high', value: String(high) },
      { label: 'Swaps', value: String(swaps) },
      { label: 'Action', value: action, tone },
    ];

    steps.push({
      title: 'Place three partition pointers',
      caption: `Start with low=0, mid=0, and high=${high}. Everything in [mid..high] is still unclassified.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: [...arr],
        states: makeStates(n, low, mid, high),
        pointers: makePointers(low, mid, high, n),
        aux: makeAux('Initialized'),
      },
    });

    while (mid <= high) {
      const val = arr[mid];

      if (val === 0) {
        const swapped = low !== mid;
        if (swapped) {
          [arr[low], arr[mid]] = [arr[mid], arr[low]];
          swaps++;
        }
        const prevLow = low;
        const prevMid = mid;
        low++;
        mid++;

        steps.push({
          title: `Found 0 at index ${prevMid}`,
          caption: swapped
            ? `Swap a[${prevLow}] and a[${prevMid}] so 0 joins the left zone, then advance low=${low} and mid=${mid}.`
            : `Index ${prevMid} already sits at the low boundary, so advance low=${low} and mid=${mid}.`,
          codeLine: 3,
          scene: {
            kind: 'array',
            values: [...arr],
            states: makeStates(n, low, mid, high, [prevLow, prevMid]),
            pointers: makePointers(low, mid, high, n),
            aux: makeAux(swapped ? `Swap(${prevLow}, ${prevMid})` : 'Keep 0', 'good'),
          },
        });
      } else if (val === 1) {
        const prevMid = mid;
        mid++;

        steps.push({
          title: `Found 1 at index ${prevMid}`,
          caption: `1 belongs in the middle band, so leave it untouched and advance mid to ${mid}.`,
          codeLine: 4,
          scene: {
            kind: 'array',
            values: [...arr],
            states: makeStates(n, low, mid, high, [prevMid]),
            pointers: makePointers(low, mid, high, n),
            aux: makeAux('Advance mid'),
          },
        });
      } else {
        const swapped = mid !== high;
        if (swapped) {
          [arr[mid], arr[high]] = [arr[high], arr[mid]];
          swaps++;
        }
        const prevHigh = high;
        high--;

        steps.push({
          title: `Found 2 at index ${mid}`,
          caption: swapped
            ? `Swap a[${mid}] with a[${prevHigh}] and shrink high=${high}. Keep mid=${mid} to inspect the incoming ${arr[mid]}.`
            : `2 is already at high=${prevHigh}, so shrink high to ${high}.`,
          codeLine: 5,
          scene: {
            kind: 'array',
            values: [...arr],
            states: makeStates(n, low, mid, high, [mid, prevHigh]),
            pointers: makePointers(low, mid, high, n),
            aux: makeAux(swapped ? `Swap(${mid}, ${prevHigh})` : 'Keep 2', 'highlight'),
          },
        });
      }
    }

    steps.push({
      title: 'Three-way partition complete',
      caption: `mid (${mid}) crossed high (${high}), leaving all 0s, 1s, and 2s grouped in ${swaps} swap${swaps === 1 ? '' : 's'}.`,
      codeLine: 6,
      scene: {
        kind: 'array',
        values: [...arr],
        states: makeStates(n, low, mid, high, [], true),
        aux: [
          { label: 'Result', value: `[${arr.join(', ')}]`, tone: 'good' },
          { label: 'Total Swaps', value: String(swaps), tone: 'highlight' },
        ],
      },
    });

    return {
      steps,
      output: { sorted: arr, swaps },
    };
  },
};
