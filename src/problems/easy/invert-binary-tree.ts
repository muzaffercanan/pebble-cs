import type {
  AnimationStep,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface InvertTreeNodeInput {
  id: string;
  label: string;
  leftId?: string;
  rightId?: string;
}

export interface InvertTreeInput {
  rootId: string;
  nodes: InvertTreeNodeInput[];
}

export interface InvertTreeOutput {
  inOrder: string[];
  levelOrder: string[];
  swaps: number;
}

interface MutableNode {
  id: string;
  label: string;
  leftId?: string;
  rightId?: string;
}

const LEVEL_Y = [46, 108, 172, 232];
const LEVEL_DX = [130, 65, 34, 18];

export const invertBinaryTree: ProblemDefinition<
  InvertTreeInput,
  InvertTreeOutput
> = {
  slug: 'invert-binary-tree',
  title: 'Invert Binary Tree Mirror',
  hook: 'Flip every node’s left and right branches like turning pages in a pocket mirror until the whole tree is reflected.',
  course: 'graphs-trees',
  difficulty: 'easy',
  stageKind: 'tree',
  intuition:
    'Mirroring an entire tree looks big, yet each node only performs one local trade: swap its left child pointer with its right child pointer. Walking top-down with a queue flips each parent first, dragging its whole subtree across the centerline before we visit the children below.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(w)',
  pseudocode: [
    'queue = [root]',
    'while queue is not empty:',
    '  node = queue.shift()',
    '  swap(node.left, node.right)',
    '  if node.left: queue.push(node.left)',
    '  if node.right: queue.push(node.right)',
    'return root',
  ],
  presets: [
    {
      id: 'classic-seven',
      label: 'Balanced Tree (7 nodes)',
      input: {
        rootId: '4',
        nodes: [
          { id: '4', label: '4', leftId: '2', rightId: '7' },
          { id: '2', label: '2', leftId: '1', rightId: '3' },
          { id: '7', label: '7', leftId: '6', rightId: '9' },
          { id: '1', label: '1' },
          { id: '3', label: '3' },
          { id: '6', label: '6' },
          { id: '9', label: '9' },
        ],
      },
    },
    {
      id: 'lopsided',
      label: 'Lopsided Tree (6 nodes)',
      input: {
        rootId: 'A',
        nodes: [
          { id: 'A', label: 'A', leftId: 'B', rightId: 'C' },
          { id: 'B', label: 'B', leftId: 'D', rightId: 'E' },
          { id: 'C', label: 'C', rightId: 'F' },
          { id: 'D', label: 'D' },
          { id: 'E', label: 'E' },
          { id: 'F', label: 'F' },
        ],
      },
    },
    {
      id: 'zigzag-spine',
      label: 'Zigzag Spine (4 nodes)',
      input: {
        rootId: '10',
        nodes: [
          { id: '10', label: '10', leftId: '5' },
          { id: '5', label: '5', rightId: '8' },
          { id: '8', label: '8', leftId: '6' },
          { id: '6', label: '6' },
        ],
      },
    },
  ],
  generate(input) {
    const byId = new Map<string, MutableNode>(
      input.nodes.map((n) => [n.id, { ...n }]),
    );
    const steps: AnimationStep[] = [];
    const queue: string[] = [input.rootId];
    const doneSet = new Set<string>();
    let swaps = 0;

    const collectInOrder = (id: string | undefined, out: string[]) => {
      if (!id) return;
      const node = byId.get(id);
      if (!node) return;
      collectInOrder(node.leftId, out);
      out.push(node.label);
      collectInOrder(node.rightId, out);
    };

    const collectLevelOrder = (): string[] => {
      const out: string[] = [];
      const q = [input.rootId];
      while (q.length > 0) {
        const id = q.shift()!;
        const node = byId.get(id);
        if (!node) continue;
        out.push(node.label);
        if (node.leftId) q.push(node.leftId);
        if (node.rightId) q.push(node.rightId);
      }
      return out;
    };

    const layoutTree = (
      currentId: string | null,
      highlightChildren: Set<string>,
      allDone = false,
    ): TreeNodeView[] => {
      const frontier = new Set(queue);
      const views: TreeNodeView[] = [];

      const place = (
        id: string,
        x: number,
        depth: number,
        parentId?: string,
      ) => {
        const node = byId.get(id);
        if (!node) return;
        let state: GraphNodeState = 'unvisited';
        if (allDone) {
          state = 'path';
        } else if (id === currentId) {
          state = 'current';
        } else if (highlightChildren.has(id) || frontier.has(id)) {
          state = 'frontier';
        } else if (doneSet.has(id)) {
          state = 'settled';
        }

        const badge =
          id === currentId ? 'L<->R' : highlightChildren.has(id) ? 'flipped' : undefined;
        views.push({
          id: node.id,
          label: node.label,
          x,
          y: LEVEL_Y[depth] ?? 232,
          parentId,
          badge,
          state,
        });

        const dx = LEVEL_DX[depth] ?? 18;
        if (node.leftId) place(node.leftId, x - dx, depth + 1, node.id);
        if (node.rightId) place(node.rightId, x + dx, depth + 1, node.id);
      };

      place(input.rootId, 280, 0);
      return views;
    };

    const formatQueue = () =>
      queue.length === 0
        ? 'empty'
        : queue.map((id) => byId.get(id)?.label ?? id).join(' -> ');

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      currentId: string | null,
      highlightChildren = new Set<string>(),
      allDone = false,
    ) => {
      const inOrder: string[] = [];
      collectInOrder(input.rootId, inOrder);
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'tree',
          nodes: layoutTree(currentId, highlightChildren, allDone),
          aux: [
            {
              label: 'Queue',
              value: formatQueue(),
              tone: queue.length > 0 ? 'highlight' : 'default',
            },
            { label: 'Swaps', value: String(swaps) },
            {
              label: 'In-Order',
              value: inOrder.join(' '),
              tone: allDone ? 'good' : 'default',
            },
          ],
        },
      });
    };

    const rootLabel = byId.get(input.rootId)?.label ?? input.rootId;
    pushStep(
      `Seed queue with root ${rootLabel}`,
      `Place ${rootLabel} in the BFS queue so we mirror the tree level by level from top to bottom.`,
      1,
      null,
    );

    while (queue.length > 0) {
      const id = queue.shift()!;
      const node = byId.get(id);
      if (!node) continue;

      const oldLeft = node.leftId;
      const oldRight = node.rightId;
      const hasAnyChild = Boolean(oldLeft || oldRight);

      node.leftId = oldRight;
      node.rightId = oldLeft;
      if (hasAnyChild) swaps += 1;

      const flippedKids = new Set<string>();
      if (node.leftId) flippedKids.add(node.leftId);
      if (node.rightId) flippedKids.add(node.rightId);

      const leftName = oldLeft ? byId.get(oldLeft)?.label : 'null';
      const rightName = oldRight ? byId.get(oldRight)?.label : 'null';

      pushStep(
        hasAnyChild
          ? `Flip children of ${node.label} (${leftName} <-> ${rightName})`
          : `Leaf ${node.label} has no branches to flip`,
        hasAnyChild
          ? `Pop ${node.label} and trade its left (${leftName}) and right (${rightName}) pointers, carrying their subtrees across.`
          : `Pop leaf ${node.label}; both child pointers are null, so swapping leaves it unchanged.`,
        4,
        node.id,
        flippedKids,
      );

      if (node.leftId) queue.push(node.leftId);
      if (node.rightId) queue.push(node.rightId);
      doneSet.add(node.id);

      if (flippedKids.size > 0) {
        const queuedNames = [node.leftId, node.rightId]
          .filter((cid): cid is string => Boolean(cid))
          .map((cid) => byId.get(cid)?.label ?? cid);
        pushStep(
          `Enqueue ${queuedNames.join(' and ')}`,
          `Push ${queuedNames.join(' then ')} into the queue so their own subtrees get mirrored next.`,
          node.rightId ? 6 : 5,
          null,
        );
      }
    }

    const inOrder: string[] = [];
    collectInOrder(input.rootId, inOrder);
    const levelOrder = collectLevelOrder();

    pushStep(
      `Mirror complete in ${swaps} swap${swaps === 1 ? '' : 's'}`,
      `Every node’s left and right branches have traded places. Final level-order: ${levelOrder.join(' -> ')}.`,
      7,
      null,
      new Set<string>(),
      true,
    );

    return {
      steps,
      output: { inOrder, levelOrder, swaps },
    };
  },
};
