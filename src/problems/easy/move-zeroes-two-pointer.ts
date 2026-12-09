import type {
  AnimationStep,
  ArrayPointer,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface MoveZeroesInput {
  nums: number[];
}

export interface MoveZeroesOutput {
  nums: number[];
  swaps: number;
}

export const moveZeroesTwoPointer: ProblemDefinition<
  MoveZeroesInput,
  MoveZeroesOutput
> = {
  slug: 'move-zeroes-two-pointer',
  title: 'Move Zeroes In-Place',
  hook: 'Pack every non-zero tile onto the left side of the shelf with two fingers, leaving zeroes to settle at the back.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'A slow write finger marks the boundary right after the packed non-zero tiles. As the fast scan finger moves across the shelf, every zero is left behind and every non-zero jumps into the write slot. Everything to the left of write stays in its original order, and the gap between write and scan holds only zeroes.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'write = 0',
    'for scan = 0 to nums.length - 1:',
    '  if nums[scan] != 0:',
    '    if write != scan: swap nums[write], nums[scan]',
    '    write += 1',
    'return nums',
  ],
  presets: [
    {
      id: 'mixed-zeroes',
      label: 'Mixed Zeroes',
      input: { nums: [0, 3, 0, 1, 5, 0, 2] },
    },
    {
      id: 'leading-pack',
      label: 'Packed Prefix',
      input: { nums: [4, 2, 0, 0, 7] },
    },
    {
      id: 'all-zeroes',
      label: 'All Zeroes',
      input: { nums: [0, 0, 0, 0] },
    },
  ],
  generate(input) {
    const nums = [...input.nums];
    const steps: AnimationStep[] = [];
    let write = 0;
    let swaps = 0;

    const buildStates = (
      w: number,
      s: number,
      highlightMode: 'scan' | 'swap' | 'done',
    ): TileState[] =>
      nums.map((val, idx) => {
        if (highlightMode === 'done') {
          return val !== 0 ? 'found' : 'muted';
        }
        if (highlightMode === 'swap' && (idx === w || idx === s)) {
          return 'compare';
        }
        if (idx === s) return 'active';
        if (idx < w) return 'found';
        if (idx < s) return 'muted';
        return 'idle';
      });

    const buildPointers = (w: number, s: number): ArrayPointer[] => {
      const pointers: ArrayPointer[] = [];
      if (w < nums.length) {
        pointers.push({ index: w, label: 'W', tone: 'mint' });
      }
      if (s < nums.length) {
        pointers.push({ index: s, label: 'S', tone: 'sky' });
      }
      return pointers;
    };

    steps.push({
      title: 'Place write and scan fingers at index 0',
      caption:
        'Start with W = 0 so the next non-zero tile we see lands at the very front of the array.',
      codeLine: 1,
      scene: {
        kind: 'array',
        values: [...nums],
        states: buildStates(0, 0, 'scan'),
        pointers: buildPointers(0, 0),
        aux: [
          { label: 'Write', value: '0' },
          { label: 'Swaps', value: '0' },
        ],
      },
    });

    for (let scan = 0; scan < nums.length; scan++) {
      const val = nums[scan];

      if (val === 0) {
        steps.push({
          title: `Skip zero at index ${scan}`,
          caption: `nums[${scan}] is 0, so leave it behind and keep W pinned at ${write} waiting for a non-zero tile.`,
          codeLine: 3,
          scene: {
            kind: 'array',
            values: [...nums],
            states: buildStates(write, scan, 'scan'),
            pointers: buildPointers(write, scan),
            aux: [
              { label: 'Scan', value: `[${scan}] = 0` },
              { label: 'Write', value: String(write) },
              { label: 'Swaps', value: String(swaps) },
            ],
          },
        });
        continue;
      }

      if (write !== scan) {
        const moved = nums[scan];
        nums[scan] = nums[write];
        nums[write] = moved;
        swaps += 1;

        steps.push({
          title: `Swap ${moved} from [${scan}] into write slot [${write}]`,
          caption: `${moved} is non-zero, so swap it forward with the zero sitting at W = ${write} and advance W to ${write + 1}.`,
          codeLine: 4,
          scene: {
            kind: 'array',
            values: [...nums],
            states: buildStates(write, scan, 'swap'),
            pointers: buildPointers(write, scan),
            aux: [
              { label: 'Moved', value: `${moved} -> [${write}]`, tone: 'highlight' },
              { label: 'Write', value: `${write} -> ${write + 1}` },
              { label: 'Swaps', value: String(swaps), tone: 'good' },
            ],
          },
        });
      } else {
        steps.push({
          title: `Keep ${val} in slot [${write}]`,
          caption: `W and S both sit at ${scan}, so ${val} is already packed at the front. Advance W to ${write + 1} with no swap needed.`,
          codeLine: 5,
          scene: {
            kind: 'array',
            values: [...nums],
            states: buildStates(write + 1, scan, 'scan'),
            pointers: buildPointers(write, scan),
            aux: [
              { label: 'Kept', value: `[${write}] = ${val}`, tone: 'good' },
              { label: 'Write', value: `${write} -> ${write + 1}` },
              { label: 'Swaps', value: String(swaps) },
            ],
          },
        });
      }

      write += 1;
    }

    steps.push({
      title: `Done — ${write} non-zero tiles packed left`,
      caption: `All ${write} non-zero tiles sit in their original order at indices 0..${Math.max(0, write - 1)}, and the remaining zeroes rest at the tail.`,
      codeLine: 6,
      scene: {
        kind: 'array',
        values: [...nums],
        states: buildStates(write, nums.length, 'done'),
        aux: [
          { label: 'Non-Zeroes', value: String(write), tone: 'good' },
          { label: 'Swaps', value: String(swaps) },
          { label: 'Result', value: `[${nums.join(', ')}]`, tone: 'highlight' },
        ],
      },
    });

    return { steps, output: { nums, swaps } };
  },
};
