import type {
  AnimationStep,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface MinHeapInsertInput {
  heap: number[];
  insertValues: number[];
}

export interface MinHeapInsertOutput {
  heap: number[];
  swaps: number;
}

function buildTreeNodes(
  heap: number[],
  states: Record<number, GraphNodeState>,
): TreeNodeView[] {
  return heap.map((val, idx) => {
    const level = Math.floor(Math.log2(idx + 1));
    const levelStart = (1 << level) - 1;
    const posInLevel = idx - levelStart;
    const countInLevel = 1 << level;
    const x = Math.round(55 + ((posInLevel + 0.5) / countInLevel) * 450);
    const y = 58 + level * 56;
    return {
      id: `n-${idx}`,
      label: String(val),
      x,
      y,
      parentId: idx === 0 ? undefined : `n-${Math.floor((idx - 1) / 2)}`,
      badge: `[${idx}]`,
      state: states[idx] ?? 'settled',
    };
  });
}

export const minHeapBubbleUp: ProblemDefinition<
  MinHeapInsertInput,
  MinHeapInsertOutput
> = {
  slug: 'min-heap-bubble-up',
  title: 'Binary Min-Heap Insert',
  hook: 'Append a new value at the bottom leaf, then bubble it upward past larger parents until the min-heap rule holds.',
  course: 'graphs-trees',
  difficulty: 'easy',
  stageKind: 'tree',
  intuition:
    'A min-heap keeps the smallest value at the root and ensures every parent is smaller than or equal to its children. Dropping a new number into the next open leaf preserves the compact tree shape, and swapping it upward whenever it beats its parent repairs only the single path back to the root. Because that path has length O(log n), insertions stay fast.',
  timeComplexity: 'O(log n) per insert',
  spaceComplexity: 'O(n)',
  pseudocode: [
    'for each val in insertValues:',
    '  heap.append(val)',
    '  i ← heap.length - 1',
    '  while i > 0 and heap[i] < heap[parent(i)]:',
    '    swap heap[i] with heap[parent(i)]',
    '    i ← parent(i)',
    'return heap',
  ],
  presets: [
    {
      id: 'climb-to-root',
      label: 'Bubble All the Way to Root',
      input: { heap: [6, 10, 14, 18, 22, 19], insertValues: [4] },
    },
    {
      id: 'partial-bubble',
      label: 'Two Inserts (Partial Climb)',
      input: { heap: [3, 9, 7, 15, 14, 12], insertValues: [5, 11] },
    },
    {
      id: 'mixed-order',
      label: 'No Swap Then Climb',
      input: { heap: [2, 5, 8, 12], insertValues: [20, 4] },
    },
  ],
  generate(input) {
    const heap = [...input.heap];
    const steps: AnimationStep[] = [];
    let swaps = 0;

    steps.push({
      title: 'Initial Min-Heap',
      caption: `Start with a valid min-heap of ${heap.length} nodes. Next to insert: ${input.insertValues.join(', ')}.`,
      codeLine: 1,
      scene: {
        kind: 'tree',
        nodes: buildTreeNodes(heap, {}),
        aux: [
          { label: 'Heap Size', value: String(heap.length) },
          { label: 'Min (Root)', value: heap.length > 0 ? String(heap[0]) : '—' },
          { label: 'Swaps', value: '0' },
        ],
      },
    });

    for (const val of input.insertValues) {
      heap.push(val);
      let i = heap.length - 1;

      steps.push({
        title: `Append ${val} at Leaf [${i}]`,
        caption: `Place ${val} in the next open leaf at index ${i} so the tree stays complete.`,
        codeLine: 2,
        scene: {
          kind: 'tree',
          nodes: buildTreeNodes(heap, { [i]: 'current' }),
          aux: [
            { label: 'Inserting', value: String(val), tone: 'highlight' },
            { label: 'Index', value: `[${i}]` },
            { label: 'Swaps', value: String(swaps) },
          ],
        },
      });

      while (i > 0) {
        const parent = Math.floor((i - 1) / 2);
        const childVal = heap[i];
        const parentVal = heap[parent];

        steps.push({
          title: `Compare [${i}] (${childVal}) with Parent [${parent}] (${parentVal})`,
          caption:
            childVal < parentVal
              ? `${childVal} is smaller than parent ${parentVal}, violating the min-heap rule.`
              : `${childVal} is at least parent ${parentVal}, so the min-heap property holds.`,
          codeLine: 4,
          scene: {
            kind: 'tree',
            nodes: buildTreeNodes(heap, {
              [i]: 'current',
              [parent]: 'frontier',
            }),
            aux: [
              { label: 'Child', value: `${childVal} @ [${i}]`, tone: 'highlight' },
              { label: 'Parent', value: `${parentVal} @ [${parent}]` },
              { label: 'Swaps', value: String(swaps) },
            ],
          },
        });

        if (childVal < parentVal) {
          heap[i] = parentVal;
          heap[parent] = childVal;
          swaps += 1;
          const oldIdx = i;
          i = parent;

          steps.push({
            title: `Swap ${childVal} Up to [${i}]`,
            caption: `Exchange ${childVal} and ${parentVal}. Now track ${childVal} at index ${i}.`,
            codeLine: 5,
            scene: {
              kind: 'tree',
              nodes: buildTreeNodes(heap, {
                [i]: 'path',
                [oldIdx]: 'frontier',
              }),
              aux: [
                { label: 'Moved', value: `${childVal} -> [${i}]`, tone: 'good' },
                { label: 'Swaps', value: String(swaps), tone: 'highlight' },
              ],
            },
          });
        } else {
          break;
        }
      }

      steps.push({
        title: `Settled ${val} at [${i}]`,
        caption:
          i === 0
            ? `${val} reached the root and is now the new minimum of the heap.`
            : `${val} rests at index ${i} with every parent smaller than its children.`,
        codeLine: 6,
        scene: {
          kind: 'tree',
          nodes: buildTreeNodes(heap, { [i]: 'path' }),
          aux: [
            { label: 'Heap Size', value: String(heap.length) },
            { label: 'Min (Root)', value: String(heap[0]), tone: 'good' },
            { label: 'Swaps', value: String(swaps) },
          ],
        },
      });
    }

    steps.push({
      title: 'Min-Heap Complete',
      caption: `Finished inserting ${input.insertValues.length} value${
        input.insertValues.length === 1 ? '' : 's'
      } with ${swaps} total swap${swaps === 1 ? '' : 's'}. Root minimum is ${heap[0]}.`,
      codeLine: 7,
      scene: {
        kind: 'tree',
        nodes: buildTreeNodes(heap, { 0: 'path' }),
        aux: [
          { label: 'Heap Size', value: String(heap.length) },
          { label: 'Min (Root)', value: String(heap[0]), tone: 'good' },
          { label: 'Total Swaps', value: String(swaps) },
        ],
      },
    });

    return {
      steps,
      output: { heap, swaps },
    };
  },
};
