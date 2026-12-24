import type { AnimationStep, AuxItem, GraphNodeState, ProblemDefinition, TreeNodeView } from '../../engine/types';

export interface LevelOrderNodeInput { id: string; label: string; leftId?: string; rightId?: string; }
export interface LevelOrderTreeInput { rootId: string; nodes: LevelOrderNodeInput[]; }
export interface LevelOrderTreeOutput { levels: string[][]; order: string[]; depth: number; }

const LEVEL_Y = [46, 112, 182, 246];
const LEVEL_DX = [132, 66, 34, 18];

const n = (id: string, label: string, leftId?: string, rightId?: string): LevelOrderNodeInput => ({
  id,
  label,
  leftId,
  rightId,
});

const PSEUDOCODE = [
  'if root is null: return []',
  'queue = [root]; levels = []',
  'while queue is not empty:',
  '  size = len(queue); row = []',
  '  for i in 0 .. size - 1:',
  '    node = queue.shift(); row.push(node.val)',
  '    if node.left: queue.push(node.left)',
  '    if node.right: queue.push(node.right)',
  '  levels.push(row)',
  'return levels',
];

export const levelOrderTreeBfs: ProblemDefinition<LevelOrderTreeInput, LevelOrderTreeOutput> = {
  slug: 'level-order-tree-bfs',
  title: 'Binary Tree Level-Order BFS',
  hook: 'Sweep a binary tree one horizontal floor at a time using a FIFO queue so every parent introduces its children before moving deeper.',
  course: 'graphs-trees',
  difficulty: 'easy',
  stageKind: 'tree',
  intuition:
    'Recursive DFS plunges straight down one branch and postpones siblings until later. To visit nodes floor by floor, drop the root into a FIFO queue and lock in the queue length at the start of each level. That snapshot count guarantees you pop only nodes from the current floor while their children wait politely at the back for the next wave.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(w)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'full-three-levels',
      label: 'Full Binary Tree (7 nodes)',
      input: {
        rootId: 'n1',
        nodes: [
          n('n1', '1', 'n2', 'n3'), n('n2', '2', 'n4', 'n5'), n('n3', '3', 'n6', 'n7'),
          n('n4', '4'), n('n5', '5'), n('n6', '6'), n('n7', '7'),
        ],
      },
    },
    {
      id: 'sparse-four-levels',
      label: 'Uneven & Sparse Tree (8 nodes)',
      input: {
        rootId: 'r8',
        nodes: [
          n('r8', '8', 'r4', 'r12'), n('r4', '4', 'r2'), n('r12', '12', 'r10', 'r15'),
          n('r2', '2', undefined, 'r3'), n('r10', '10', 'r9'), n('r15', '15'),
          n('r3', '3'), n('r9', '9'),
        ],
      },
    },
    {
      id: 'zigzag-spine',
      label: 'Zigzag Spine (4 nodes)',
      input: {
        rootId: 'a',
        nodes: [n('a', 'A', 'b'), n('b', 'B', undefined, 'c'), n('c', 'C', 'd'), n('d', 'D')],
      },
    },
  ],
  generate(input) {
    const byId = new Map(input.nodes.map((node) => [node.id, node]));
    const steps: AnimationStep[] = [];
    const levels: string[][] = [];
    const order: string[] = [];
    const queue: string[] = [];
    const settled = new Set<string>();
    const badges = new Map<string, string>();

    const labelOf = (id: string) => byId.get(id)?.label ?? id;
    const formatQueue = () => (queue.length > 0 ? queue.map(labelOf).join(', ') : 'empty');
    const formatLevels = () =>
      levels.length > 0 ? levels.map((r) => `[${r.join(',')}]`).join(' ') : 'none yet';

    const buildNodes = (currentId: string | null): TreeNodeView[] => {
      const queuedSet = new Set(queue);
      const views: TreeNodeView[] = [];
      const place = (id: string, x: number, depth: number, parentId?: string) => {
        const node = byId.get(id);
        if (!node) return;
        let state: GraphNodeState = 'unvisited';
        if (id === currentId) state = 'current';
        else if (settled.has(id)) state = 'settled';
        else if (queuedSet.has(id)) state = 'frontier';

        views.push({
          id: node.id,
          label: node.label,
          x,
          y: LEVEL_Y[depth] ?? 246,
          parentId,
          badge: badges.get(id),
          state,
        });
        const dx = LEVEL_DX[depth] ?? 18;
        if (node.leftId) place(node.leftId, x - dx, depth + 1, node.id);
        if (node.rightId) place(node.rightId, x + dx, depth + 1, node.id);
      };
      place(input.rootId, 280, 0);
      return views;
    };

    const pushStep = (title: string, caption: string, codeLine: number, currentId: string | null, aux: AuxItem[]) => {
      steps.push({ title, caption, codeLine, scene: { kind: 'tree', nodes: buildNodes(currentId), aux } });
    };

    queue.push(input.rootId);
    badges.set(input.rootId, 'L0');
    pushStep(
      `Seed queue with root ${labelOf(input.rootId)}`,
      `Place root ${labelOf(input.rootId)} into the FIFO queue at depth 0 so the first level wave can begin.`,
      2, null, [{ label: 'Queue', value: formatQueue(), tone: 'highlight' }, { label: 'Levels', value: formatLevels() }],
    );

    let levelIdx = 0;
    while (queue.length > 0) {
      const levelSize = queue.length;
      const row: string[] = [];

      pushStep(
        `Lock Level ${levelIdx} size = ${levelSize}`,
        `Count ${levelSize} node${levelSize === 1 ? '' : 's'} currently waiting in the queue (${formatQueue()}). Locking this count prevents deeper children from mixing into Level ${levelIdx}.`,
        4, null,
        [
          { label: 'Level', value: `L${levelIdx} (size=${levelSize})`, tone: 'highlight' },
          { label: 'Row', value: '[]' },
          { label: 'Queue', value: formatQueue() },
          { label: 'Levels', value: formatLevels() },
        ],
      );

      for (let i = 0; i < levelSize; i++) {
        const id = queue.shift()!;
        const node = byId.get(id)!;
        row.push(node.label);
        order.push(node.label);

        const added: string[] = [];
        if (node.leftId) { queue.push(node.leftId); badges.set(node.leftId, `L${levelIdx + 1}`); added.push(labelOf(node.leftId)); }
        if (node.rightId) { queue.push(node.rightId); badges.set(node.rightId, `L${levelIdx + 1}`); added.push(labelOf(node.rightId)); }

        const childText = added.length > 0
          ? `enqueue ${added.join(' and ')} at the back for Level ${levelIdx + 1}`
          : 'it has no children to enqueue';

        pushStep(
          `Pop ${node.label} into Level ${levelIdx} row`,
          `Dequeue ${node.label} (${i + 1}/${levelSize} on Level ${levelIdx}), append it to the row, and ${childText}.`,
          added.length > 0 ? (node.leftId ? 7 : 8) : 6, node.id,
          [
            { label: 'Level', value: `L${levelIdx} (${i + 1}/${levelSize})` },
            { label: 'Row', value: `[${row.join(', ')}]`, tone: 'good' },
            { label: 'Queue', value: formatQueue(), tone: queue.length > 0 ? 'highlight' : 'default' },
          ],
        );
        settled.add(node.id);
      }

      levels.push(row);
      pushStep(
        `Commit Level ${levelIdx}: [${row.join(', ')}]`,
        `Finished all ${levelSize} node${levelSize === 1 ? '' : 's'} on Level ${levelIdx}. Commit [${row.join(', ')}] before advancing to the next queue wave.`,
        9, null,
        [
          { label: 'Committed', value: `L${levelIdx}: [${row.join(', ')}]`, tone: 'good' },
          { label: 'Queue', value: formatQueue(), tone: queue.length > 0 ? 'highlight' : 'default' },
          { label: 'Levels', value: formatLevels() },
        ],
      );
      levelIdx += 1;
    }

    pushStep(
      `Level-order complete (${levels.length} levels, ${order.length} nodes)`,
      `Queue is empty after visiting ${order.join(' -> ')} across ${levels.length} horizontal levels.`,
      10, null,
      [
        { label: 'Order', value: order.join(' -> '), tone: 'good' },
        { label: 'Levels', value: formatLevels(), tone: 'highlight' },
        { label: 'Depth', value: String(levels.length) },
      ],
    );

    return { steps, output: { levels, order, depth: levels.length } };
  },
};
