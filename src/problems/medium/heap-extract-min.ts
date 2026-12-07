import type { AnimationStep, GraphNodeState, ProblemDefinition, TreeNodeView } from '../../engine/types';

export interface HeapExtractInput {
  heap: number[];
}

export interface HeapExtractOutput {
  min: number;
  heap: number[];
}

function buildHeapTree(
  heap: number[],
  stateMap: Record<number, GraphNodeState>,
  badgeMap: Record<number, string> = {},
): TreeNodeView[] {
  return heap.map((val, idx) => {
    const level = Math.floor(Math.log2(idx + 1));
    const slots = 2 ** level;
    const posInLevel = idx - (slots - 1);
    const x = Math.round(55 + ((posInLevel + 0.5) / slots) * 450);
    const y = 60 + level * 80;
    return {
      id: String(idx),
      label: String(val),
      x,
      y,
      parentId: idx === 0 ? undefined : String(Math.floor((idx - 1) / 2)),
      badge: badgeMap[idx],
      state: stateMap[idx] ?? 'unvisited',
    };
  });
}

export const heapExtractMin: ProblemDefinition<HeapExtractInput, HeapExtractOutput> = {
  slug: 'heap-extract-min',
  title: 'Binary Min-Heap Extract-Min',
  hook: 'Pop the root minimum, plug the gap with the last leaf, and sift it down past smaller children.',
  course: 'graphs-trees',
  difficulty: 'medium',
  stageKind: 'tree',
  intuition:
    'A binary min-heap keeps the smallest item at the root while staying a compact, complete tree. Pulling the root leaves a hole at the top, so we move the very last leaf into index 0 to preserve the tree shape, then repeatedly swap it with its smaller child until both children are at least as large.',
  timeComplexity: 'O(log n)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'minVal = heap[0]',
    'heap[0] = heap.pop()',
    'i = 0',
    'while 2*i + 1 < heap.length:',
    '  c = smallerChild(i)',
    '  if heap[i] <= heap[c]: break',
    '  swap(heap[i], heap[c]); i = c',
  ],
  presets: [
    {
      id: 'full-sift',
      label: 'Full Sift-Down [3,8,5,14,10,9,12]',
      input: { heap: [3, 8, 5, 14, 10, 9, 12] },
    },
    {
      id: 'left-branch',
      label: 'Left Branch [2,4,7,6,9,11]',
      input: { heap: [2, 4, 7, 6, 9, 11] },
    },
    {
      id: 'early-stop',
      label: 'Early Stop [5,9,10,15,18,14,11]',
      input: { heap: [5, 9, 10, 15, 18, 14, 11] },
    },
  ],
  generate(input) {
    const heap = [...input.heap];
    const minVal = heap[0];
    const lastIdx = heap.length - 1;
    const steps: AnimationStep[] = [];

    steps.push({
      title: `Extract root minimum ${minVal}`,
      caption: `The smallest element is always at index 0 (${minVal}). The last leaf (${heap[lastIdx]}) will replace it to keep the tree complete.`,
      codeLine: 1,
      scene: {
        kind: 'tree',
        nodes: buildHeapTree(
          heap,
          { 0: 'path', [lastIdx]: 'frontier' },
          { 0: 'min', [lastIdx]: 'last' },
        ),
        aux: [
          { label: 'Array', value: `[${heap.join(', ')}]` },
          { label: 'Extract', value: String(minVal), tone: 'highlight' },
        ],
      },
    });

    const movedVal = heap.pop() as number;
    if (heap.length > 0) {
      heap[0] = movedVal;
    }

    steps.push({
      title: `Move last leaf ${movedVal} to root`,
      caption: `Placing ${movedVal} at index 0 preserves the complete binary tree shape, but may violate the min-heap rule below it.`,
      codeLine: 2,
      scene: {
        kind: 'tree',
        nodes: buildHeapTree(heap, { 0: 'current' }, { 0: 'i=0' }),
        aux: [
          { label: 'Extracted', value: String(minVal), tone: 'good' },
          { label: 'Array', value: `[${heap.join(', ')}]` },
        ],
      },
    });

    let i = 0;
    let swaps = 0;

    while (2 * i + 1 < heap.length) {
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      const smallest = right < heap.length && heap[right] < heap[left] ? right : left;

      const cmpStates: Record<number, GraphNodeState> = { [i]: 'current', [left]: 'frontier' };
      const cmpBadges: Record<number, string> = { [i]: `i=${i}`, [smallest]: 'smaller' };
      if (right < heap.length) {
        cmpStates[right] = 'frontier';
      }

      steps.push({
        title: `Compare ${heap[i]} with smaller child ${heap[smallest]}`,
        caption:
          right < heap.length
            ? `Between children ${heap[left]} and ${heap[right]}, the smaller child is ${heap[smallest]} at index ${smallest}.`
            : `Only left child ${heap[left]} exists at index ${left}, so compare ${heap[i]} against ${heap[left]}.`,
        codeLine: 5,
        scene: {
          kind: 'tree',
          nodes: buildHeapTree(heap, cmpStates, cmpBadges),
          aux: [
            { label: 'Parent vs Child', value: `${heap[i]} vs ${heap[smallest]}`, tone: 'highlight' },
            { label: 'Array', value: `[${heap.join(', ')}]` },
          ],
        },
      });

      if (heap[i] <= heap[smallest]) {
        steps.push({
          title: `Heap order holds: ${heap[i]} <= ${heap[smallest]}`,
          caption: `${heap[i]} is already smaller than or equal to its smallest child (${heap[smallest]}), so sift-down stops early.`,
          codeLine: 6,
          scene: {
            kind: 'tree',
            nodes: buildHeapTree(heap, { [i]: 'settled', [smallest]: 'settled' }, { [i]: 'ok' }),
            aux: [
              { label: 'Swaps', value: String(swaps) },
              { label: 'Array', value: `[${heap.join(', ')}]` },
            ],
          },
        });
        break;
      }

      const promoted = heap[smallest];
      [heap[i], heap[smallest]] = [heap[smallest], heap[i]];
      swaps += 1;

      steps.push({
        title: `Swap ${heap[smallest]} down with ${promoted}`,
        caption: `Because ${promoted} < ${heap[smallest]}, promote ${promoted} to index ${i} and continue sifting ${heap[smallest]} from index ${smallest}.`,
        codeLine: 7,
        scene: {
          kind: 'tree',
          nodes: buildHeapTree(
            heap,
            { [i]: 'settled', [smallest]: 'current' },
            { [i]: 'up', [smallest]: `i=${smallest}` },
          ),
          aux: [
            { label: 'Swaps', value: String(swaps), tone: 'highlight' },
            { label: 'Array', value: `[${heap.join(', ')}]` },
          ],
        },
      });

      i = smallest;
    }

    const doneStates: Record<number, GraphNodeState> = {};
    heap.forEach((_, idx) => {
      doneStates[idx] = idx === 0 ? 'path' : 'settled';
    });

    steps.push({
      title: `Extract-min complete: returned ${minVal}`,
      caption: `The min-heap invariant is restored after ${swaps} swap${swaps === 1 ? '' : 's'}. New root minimum is ${heap[0]}.`,
      codeLine: 1,
      scene: {
        kind: 'tree',
        nodes: buildHeapTree(heap, doneStates, { 0: 'new min' }),
        aux: [
          { label: 'Returned Min', value: String(minVal), tone: 'good' },
          { label: 'New Heap', value: `[${heap.join(', ')}]`, tone: 'good' },
        ],
      },
    });

    return { steps, output: { min: minVal, heap } };
  },
};
