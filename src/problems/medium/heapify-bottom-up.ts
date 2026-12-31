import type {
  AnimationStep,
  AuxItem,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface HeapifyInput {
  values: number[];
}

export interface HeapifyOutput {
  heap: number[];
  swaps: number;
  checks: number;
}

const PSEUDOCODE = [
  'lastParent = floor(n / 2) - 1',
  'for i = lastParent down to 0:',
  '  cur = i',
  '  while 2*cur + 1 < n:',
  '    c = index of smaller child of cur',
  '    if heap[cur] <= heap[c]: break',
  '    swap(heap[cur], heap[c]); cur = c',
];

function buildHeapTree(
  heap: number[],
  states: Record<number, GraphNodeState>,
  badges: Record<number, string> = {},
): TreeNodeView[] {
  return heap.map((val, idx) => {
    const level = Math.floor(Math.log2(idx + 1));
    const slots = 1 << level;
    const pos = idx - (slots - 1);
    return {
      id: `n-${idx}`,
      label: String(val),
      x: Math.round(52 + ((pos + 0.5) / slots) * 456),
      y: 54 + level * 60,
      parentId: idx === 0 ? undefined : `n-${Math.floor((idx - 1) / 2)}`,
      badge: badges[idx] ?? `[${idx}]`,
      state: states[idx] ?? 'unvisited',
    };
  });
}

export const heapifyBottomUp: ProblemDefinition<HeapifyInput, HeapifyOutput> = {
  slug: 'heapify-bottom-up',
  title: "Floyd's Bottom-Up Heapify",
  hook: 'Turn any unsorted array into a min-heap in O(n) time by skipping leaves and sifting parents from bottom to top.',
  course: 'graphs-trees',
  difficulty: 'medium',
  stageKind: 'tree',
  intuition:
    'Inserting n values one by one costs O(n log n) because most keys enter at the bottom and can climb all the way up. ' +
    'Floyd flips the direction: every leaf already forms a valid one-node heap, so we start at floor(n/2) - 1 and sift each parent downward. ' +
    'Because half the tree sits one step from the bottom and only the root can fall the full height, total swaps stay O(n).',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(1) extra',
  pseudocode: PSEUDOCODE,
  presets: [
    { id: 'unsorted-seven', label: 'Unsorted 7-Node Array', input: { values: [9, 5, 8, 1, 4, 6, 2] } },
    { id: 'nine-early-stop', label: '9 Nodes with Early Stop', input: { values: [10, 14, 2, 18, 12, 7, 5, 16, 3] } },
    { id: 'reverse-seven', label: 'Reverse-Sorted Worst Case (7)', input: { values: [20, 15, 12, 9, 6, 4, 1] } },
  ],
  generate(input) {
    const heap = [...input.values];
    const n = heap.length;
    const lastParent = Math.floor(n / 2) - 1;
    const steps: AnimationStep[] = [];
    let swaps = 0;
    let checks = 0;

    const baseStates = (settledFrom: number): Record<number, GraphNodeState> => {
      const st: Record<number, GraphNodeState> = {};
      for (let idx = settledFrom; idx < n; idx++) st[idx] = 'settled';
      return st;
    };

    const record = (
      title: string,
      caption: string,
      codeLine: number,
      states: Record<number, GraphNodeState>,
      badges: Record<number, string>,
      aux: AuxItem[],
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: { kind: 'tree', nodes: buildHeapTree(heap, states, badges), aux },
      });
    };

    record(
      'Load Unsorted Array as Complete Tree',
      `Start with ${n} unsorted keys laid into a complete binary tree. Only indices 0..${Math.max(0, lastParent)} have children.`,
      1,
      {},
      {},
      [{ label: 'Last Parent', value: `[${lastParent}]` }, { label: 'Array', value: `[${heap.join(', ')}]` }],
    );

    const leafBadges: Record<number, string> = {};
    for (let idx = lastParent + 1; idx < n; idx++) leafBadges[idx] = 'leaf';
    record(
      `Skip Leaves [${lastParent + 1}..${n - 1}]`,
      `Every leaf has no children, so all ${n - (lastParent + 1)} leaves already satisfy the min-heap rule for free.`,
      1,
      baseStates(lastParent + 1),
      leafBadges,
      [{ label: 'Settled Leaves', value: `${lastParent + 1}..${n - 1}`, tone: 'good' }, { label: 'Swaps', value: '0' }],
    );

    for (let i = lastParent; i >= 0; i--) {
      let cur = i;
      while (2 * cur + 1 < n) {
        const left = 2 * cur + 1;
        const right = 2 * cur + 2;
        const smaller = right < n && heap[right] < heap[left] ? right : left;
        checks += 1;

        const cmpSt = baseStates(i + 1);
        cmpSt[cur] = 'current';
        cmpSt[left] = 'frontier';
        if (right < n) cmpSt[right] = 'frontier';
        const cmpBadges: Record<number, string> = { [cur]: `cur=${cur}`, [smaller]: 'min ch' };

        record(
          `Sift Root [${i}]: Compare ${heap[cur]} vs ${heap[smaller]}`,
          right < n
            ? `Check parent ${heap[cur]} at [${cur}] against smaller child ${heap[smaller]} (from ${heap[left]} and ${heap[right]}).`
            : `Only left child ${heap[left]} exists under [${cur}], so compare ${heap[cur]} against ${heap[left]}.`,
          5,
          cmpSt,
          cmpBadges,
          [{ label: 'Subtree Root', value: `[${i}]` }, { label: 'Swaps', value: String(swaps) }, { label: 'Array', value: `[${heap.join(', ')}]` }],
        );

        if (heap[cur] <= heap[smaller]) {
          const okSt = baseStates(i);
          okSt[cur] = 'path';
          record(
            `Subtree [${cur}] Holds (${heap[cur]} <= ${heap[smaller]})`,
            `${heap[cur]} is already smaller than or equal to both children, so subtree [${i}] is now a valid min-heap.`,
            6,
            okSt,
            { [cur]: 'ok' },
            [{ label: 'Subtree Root', value: `[${i}]`, tone: 'good' }, { label: 'Swaps', value: String(swaps) }],
          );
          break;
        }

        const promoted = heap[smaller];
        const demoted = heap[cur];
        [heap[cur], heap[smaller]] = [heap[smaller], heap[cur]];
        swaps += 1;
        const oldCur = cur;
        cur = smaller;

        const swapSt = baseStates(i + 1);
        swapSt[oldCur] = 'settled';
        swapSt[cur] = 2 * cur + 1 < n ? 'current' : 'path';
        record(
          `Swap ${promoted} Up, ${demoted} Down to [${cur}]`,
          `Because ${promoted} < ${demoted}, lift ${promoted} to [${oldCur}] and sink ${demoted} to [${cur}].`,
          7,
          swapSt,
          { [oldCur]: 'up', [cur]: 2 * cur + 1 < n ? `cur=${cur}` : 'leaf' },
          [{ label: 'Swaps', value: String(swaps), tone: 'highlight' }, { label: 'Array', value: `[${heap.join(', ')}]` }],
        );
      }
    }

    const doneSt = baseStates(0);
    doneSt[0] = 'path';
    record(
      'Bottom-Up Min-Heap Complete',
      `Built valid min-heap [${heap.join(', ')}] in ${swaps} swap(s) and ${checks} parent-child check(s).`,
      2,
      doneSt,
      { 0: 'min' },
      [
        { label: 'Min Root', value: String(heap[0]), tone: 'good' },
        { label: 'Swaps', value: String(swaps), tone: 'good' },
        { label: 'Array', value: `[${heap.join(', ')}]` },
      ],
    );

    return { steps, output: { heap, swaps, checks } };
  },
};
