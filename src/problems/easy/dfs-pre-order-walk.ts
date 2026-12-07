import type { AnimationStep, GraphNodeState, ProblemDefinition, TreeNodeView } from '../../engine/types';

export interface DfsTreeNode {
  id: string;
  label: string;
  x: number;
  y: number;
  parentId?: string;
  leftId?: string;
  rightId?: string;
}

export interface DfsPreOrderInput {
  nodes: DfsTreeNode[];
  rootId: string;
}

export const dfsPreOrderWalk: ProblemDefinition<DfsPreOrderInput, string[]> = {
  slug: 'dfs-pre-order-walk',
  title: 'Depth-First Search Pre-Order',
  hook: 'Visit each node the moment you arrive, then plunge down its left branch before backtracking to its right branch.',
  course: 'graphs-trees',
  difficulty: 'easy',
  stageKind: 'tree',
  intuition:
    'Think of exploring a family tree by reading a parent name aloud before checking their children. Using a stack, you push the right child first and the left child on top, so the left branch always gets popped next. That LIFO order reproduces recursive pre-order traversal (Node, Left, Right) without losing track of pending right subtrees.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(h)',
  pseudocode: [
    'stack = [root], order = []',
    'while stack is not empty:',
    '  node = stack.pop()',
    '  order.append(node)',
    '  if node.right: stack.push(node.right)',
    '  if node.left: stack.push(node.left)',
  ],
  presets: [
    {
      id: 'balanced',
      label: 'Balanced Tree (7 nodes)',
      input: {
        rootId: 'A',
        nodes: [
          { id: 'A', label: 'A', x: 280, y: 58, leftId: 'B', rightId: 'C' },
          { id: 'B', label: 'B', x: 155, y: 132, parentId: 'A', leftId: 'D', rightId: 'E' },
          { id: 'C', label: 'C', x: 405, y: 132, parentId: 'A', leftId: 'F', rightId: 'G' },
          { id: 'D', label: 'D', x: 95, y: 212, parentId: 'B' },
          { id: 'E', label: 'E', x: 215, y: 212, parentId: 'B' },
          { id: 'F', label: 'F', x: 345, y: 212, parentId: 'C' },
          { id: 'G', label: 'G', x: 465, y: 212, parentId: 'C' },
        ],
      },
    },
    {
      id: 'left-heavy',
      label: 'Left-Heavy Tree (5 nodes)',
      input: {
        rootId: 'M',
        nodes: [
          { id: 'M', label: 'M', x: 310, y: 58, leftId: 'K', rightId: 'P' },
          { id: 'K', label: 'K', x: 195, y: 130, parentId: 'M', leftId: 'H', rightId: 'L' },
          { id: 'P', label: 'P', x: 425, y: 130, parentId: 'M' },
          { id: 'H', label: 'H', x: 120, y: 212, parentId: 'K' },
          { id: 'L', label: 'L', x: 265, y: 212, parentId: 'K' },
        ],
      },
    },
    {
      id: 'sparse',
      label: 'Sparse Tree (6 nodes)',
      input: {
        rootId: '10',
        nodes: [
          { id: '10', label: '10', x: 280, y: 58, leftId: '5', rightId: '20' },
          { id: '5', label: '5', x: 160, y: 132, parentId: '10', rightId: '8' },
          { id: '20', label: '20', x: 400, y: 132, parentId: '10', leftId: '15', rightId: '25' },
          { id: '8', label: '8', x: 225, y: 212, parentId: '5' },
          { id: '15', label: '15', x: 340, y: 212, parentId: '20' },
          { id: '25', label: '25', x: 465, y: 212, parentId: '20' },
        ],
      },
    },
  ],
  generate(input) {
    const byId = new Map(input.nodes.map((node) => [node.id, node]));
    const steps: AnimationStep[] = [];
    const stack: string[] = [input.rootId];
    const order: string[] = [];
    const visitIndex = new Map<string, number>();

    const makeSceneNodes = (
      currentId: string | null,
      done = false,
    ): TreeNodeView[] => {
      const frontierSet = new Set(stack);
      return input.nodes.map((node) => {
        let state: GraphNodeState = 'unvisited';
        if (done && visitIndex.has(node.id)) {
          state = 'path';
        } else if (node.id === currentId) {
          state = 'current';
        } else if (visitIndex.has(node.id)) {
          state = 'settled';
        } else if (frontierSet.has(node.id)) {
          state = 'frontier';
        }

        const seq = visitIndex.get(node.id);
        return {
          id: node.id,
          label: node.label,
          x: node.x,
          y: node.y,
          parentId: node.parentId,
          badge: seq !== undefined ? `#${seq}` : undefined,
          state,
        };
      });
    };

    const formatStack = (): string =>
      stack.length === 0
        ? 'empty'
        : [...stack]
            .reverse()
            .map((id) => byId.get(id)?.label ?? id)
            .join(' | ');

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      currentId: string | null,
      done = false,
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'tree',
          nodes: makeSceneNodes(currentId, done),
          aux: [
            {
              label: 'Stack (top first)',
              value: formatStack(),
              tone: stack.length > 0 ? 'highlight' : 'default',
            },
            {
              label: 'Pre-Order',
              value: order.length > 0 ? order.join(' -> ') : 'none yet',
              tone: done ? 'good' : 'default',
            },
          ],
        },
      });
    };

    const root = byId.get(input.rootId);
    pushStep(
      `Seed Stack with ${root?.label ?? input.rootId}`,
      `Push root ${root?.label ?? input.rootId} onto the stack to begin pre-order depth-first search.`,
      1,
      null,
    );

    while (stack.length > 0) {
      const id = stack.pop()!;
      const node = byId.get(id);
      if (!node) continue;

      order.push(node.label);
      visitIndex.set(node.id, order.length);

      pushStep(
        `Visit ${node.label} (#${order.length})`,
        `Pop ${node.label} from the stack and record it immediately before descending into its children.`,
        4,
        node.id,
      );

      const pushed: string[] = [];
      if (node.rightId && byId.has(node.rightId)) {
        stack.push(node.rightId);
        pushed.push(`${byId.get(node.rightId)!.label} (right)`);
      }
      if (node.leftId && byId.has(node.leftId)) {
        stack.push(node.leftId);
        pushed.push(`${byId.get(node.leftId)!.label} (left)`);
      }

      if (pushed.length > 0) {
        const line = node.leftId ? 6 : 5;
        pushStep(
          `Queue Children of ${node.label}`,
          `Push ${pushed.join(', then ')} onto the stack so the leftmost child sits on top.`,
          line,
          node.id,
        );
      }
    }

    pushStep(
      'Traversal Complete',
      `Stack is empty. Pre-order sequence finished: ${order.join(' -> ')}.`,
      2,
      null,
      true,
    );

    return { steps, output: order };
  },
};
