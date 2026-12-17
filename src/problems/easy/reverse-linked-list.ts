import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphEdgeView,
  GraphNodeState,
  GraphNodeView,
  GraphScene,
  ProblemDefinition,
} from '../../engine/types';

export interface ReverseListInput {
  nodes: string[];
}

export interface ReverseListOutput {
  head: string | null;
  order: string[];
  flips: number;
}

const PSEUDOCODE = [
  'prev = null; curr = head',
  'while curr != null:',
  '  next = curr.next  // save tail before flipping',
  '  curr.next = prev  // reverse arrow',
  '  prev = curr; curr = next',
  'return prev  // new head',
];

export const reverseLinkedList: ProblemDefinition<ReverseListInput, ReverseListOutput> = {
  slug: 'reverse-linked-list',
  title: 'In-Place Linked List Reversal',
  hook: 'Flip every next arrow backward using three rolling pointers—prev, curr, and next—without copying a single node.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'graph',
  intuition:
    'You cannot aim curr.next backward at prev right away, or you would drop the rest of the chain on the floor. Save next = curr.next first to hold onto the remaining nodes, swing curr.next around to prev, and then slide both prev and curr one step right. When curr steps off the end at null, prev sits right on the new head.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(1)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'five-chain',
      label: '5-Node Chain (1 → 5)',
      input: { nodes: ['1', '2', '3', '4', '5'] },
    },
    {
      id: 'four-letters',
      label: '4-Node Letters (A → D)',
      input: { nodes: ['A', 'B', 'C', 'D'] },
    },
    {
      id: 'two-pair',
      label: '2-Node Pair (P → Q)',
      input: { nodes: ['P', 'Q'] },
    },
  ],
  generate(input) {
    const labels = input.nodes;
    const n = labels.length;
    const span = n <= 1 ? 0 : Math.min(432, (n - 1) * 120);
    const startX = 280 - span / 2;
    const positions = labels.map((_, i) => ({
      x: n <= 1 ? 280 : Math.round(startX + (span * i) / (n - 1)),
      y: 148,
    }));
    const nextPtr: (number | null)[] = labels.map((_, i) => (i + 1 < n ? i + 1 : null));
    const steps: AnimationStep[] = [];
    let flips = 0;

    const nameOf = (idx: number | null | undefined) => (idx === null || idx === undefined ? 'null' : labels[idx]);

    const buildScene = (opts: {
      prev: number | null;
      curr: number | null;
      next?: number | null;
      hasSavedNext: boolean;
      checkingEdge?: [number, number] | null;
      justFlippedEdge?: [number, number] | null;
      done?: boolean;
      extraAux?: AuxItem[];
    }): GraphScene => {
      const nodes: GraphNodeView[] = labels.map((lbl, idx) => {
        let state: GraphNodeState = 'unvisited';
        let badge: string | undefined;
        if (opts.done) {
          state = idx === opts.prev ? 'path' : 'settled';
          if (idx === opts.prev) badge = 'HEAD';
        } else if (idx === opts.curr) {
          state = 'current';
          badge = 'curr';
        } else if (opts.hasSavedNext && idx === opts.next) {
          state = 'frontier';
          badge = 'next';
        } else if (idx === opts.prev) {
          state = 'settled';
          badge = 'prev';
        } else if (opts.prev !== null && idx < opts.prev) {
          state = 'settled';
        }
        return { id: lbl, label: lbl, x: positions[idx].x, y: positions[idx].y, badge, state };
      });

      const edges: GraphEdgeView[] = [];
      for (let i = 0; i < n; i++) {
        const target = nextPtr[i];
        if (target === null) continue;
        let state: GraphEdgeState = 'idle';
        if (opts.done) state = 'path';
        else if (opts.justFlippedEdge?.[0] === i && opts.justFlippedEdge[1] === target) state = 'path';
        else if (opts.checkingEdge?.[0] === i && opts.checkingEdge[1] === target) state = 'checking';
        else if (target < i) state = 'relaxed';
        edges.push({ from: labels[i], to: labels[target], directed: true, state });
      }

      return {
        kind: 'graph',
        nodes,
        edges,
        trayTitle: 'Pointers',
        trayItems: [
          { label: 'prev', detail: nameOf(opts.prev), top: Boolean(opts.done) },
          { label: 'curr', detail: nameOf(opts.curr), top: !opts.done && opts.curr !== null },
          { label: 'next', detail: opts.hasSavedNext ? nameOf(opts.next) : '—' },
        ],
        aux: [{ label: 'Flips', value: String(flips), tone: flips > 0 ? 'good' : 'default' }, ...(opts.extraAux ?? [])],
      };
    };

    if (n === 0) {
      return {
        steps: [
          { title: 'Empty Linked List', caption: 'Head is null, so there are zero nodes to reverse.', codeLine: 1, scene: buildScene({ prev: null, curr: null, hasSavedNext: false }) },
          { title: 'Return null', caption: 'Reversing an empty list returns null immediately.', codeLine: 6, scene: buildScene({ prev: null, curr: null, hasSavedNext: false, done: true }) },
        ],
        output: { head: null, order: [], flips: 0 },
      };
    }

    let prev: number | null = null;
    let curr: number | null = 0;

    steps.push({
      title: `Place prev = null, curr = ${labels[0]}`,
      caption: `Start with prev at null before the list and curr on head ${labels[0]}. All arrows still point forward.`,
      codeLine: 1,
      scene: buildScene({ prev, curr, hasSavedNext: false, extraAux: [{ label: 'Stage', value: 'Initialize' }] }),
    });

    while (curr !== null) {
      const savedNext: number | null = nextPtr[curr];
      const currLbl = labels[curr];
      const nextLbl = nameOf(savedNext);

      steps.push({
        title: `Save next = ${nextLbl}`,
        caption: savedNext !== null
          ? `Hold onto ${nextLbl} in next before touching ${currLbl}.next so we never lose the rest of the chain.`
          : `${currLbl} is the tail, so saving curr.next sets next = null.`,
        codeLine: 3,
        scene: buildScene({
          prev, curr, next: savedNext, hasSavedNext: true,
          checkingEdge: savedNext !== null ? [curr, savedNext] : null,
          extraAux: [{ label: 'Action', value: `next = ${nextLbl}`, tone: 'highlight' }],
        }),
      });

      nextPtr[curr] = prev;
      flips += 1;
      const prevLbl = nameOf(prev);

      steps.push({
        title: `Point ${currLbl}.next → ${prevLbl}`,
        caption: prev === null
          ? `Swing ${currLbl}.next to null, turning the old head into the new tail while next keeps ${nextLbl} safe.`
          : `Reverse ${currLbl}.next to aim back at ${prevLbl}. The reversed prefix now grows to ${currLbl}.`,
        codeLine: 4,
        scene: buildScene({
          prev, curr, next: savedNext, hasSavedNext: true,
          justFlippedEdge: prev !== null ? [curr, prev] : null,
          extraAux: [{ label: 'Flipped', value: `${currLbl} → ${prevLbl}`, tone: 'good' }],
        }),
      });

      prev = curr;
      curr = savedNext;

      steps.push({
        title: `Slide prev → ${labels[prev]}, curr → ${nameOf(curr)}`,
        caption: curr !== null
          ? `Advance prev to ${labels[prev]} and step curr forward to ${labels[curr]} for the next flip.`
          : `Advance prev to ${labels[prev]} and curr to null—the loop ends with every arrow reversed.`,
        codeLine: 5,
        scene: buildScene({ prev, curr, hasSavedNext: false, extraAux: [{ label: 'Action', value: 'Advance pointers' }] }),
      });
    }

    const reversedOrder = [...labels].reverse();
    steps.push({
      title: `Return New Head ${labels[prev!]}`,
      caption: `Done in ${flips} pointer flips with O(1) extra memory: ${reversedOrder.join(' → ')} → null.`,
      codeLine: 6,
      scene: buildScene({ prev, curr: null, hasSavedNext: false, done: true, extraAux: [{ label: 'Reversed', value: reversedOrder.join(' → '), tone: 'good' }] }),
    });

    return { steps, output: { head: labels[prev!], order: reversedOrder, flips } };
  },
};
