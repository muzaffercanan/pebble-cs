import type { AnimationStep, AuxItem, GraphNodeState, ProblemDefinition, TreeNodeView } from '../../engine/types';

export interface SymNodeInput {
  id: string;
  label: string;
  leftId?: string;
  rightId?: string;
}

export interface SymmetricTreeInput {
  rootId: string;
  nodes: SymNodeInput[];
}

export interface SymmetricTreeOutput {
  symmetric: boolean;
  checkedPairs: number;
  mismatchPair: [string | null, string | null] | null;
}

const LEVEL_Y = [46, 112, 182, 246];
const LEVEL_DX = [132, 66, 34, 18];

const n = (id: string, label: string, leftId?: string, rightId?: string): SymNodeInput => ({
  id,
  label,
  leftId,
  rightId,
});

const PSEUDOCODE = [
  'if root is null: return true',
  'queue = [(root.left, root.right)]',
  'while queue is not empty:',
  '  (a, b) = queue.shift()',
  '  if a is null and b is null: continue',
  '  if a is null or b is null or a.val != b.val: return false',
  '  queue.push((a.left, b.right), (a.right, b.left))',
  'return true',
];

export const symmetricTreeCheck: ProblemDefinition<SymmetricTreeInput, SymmetricTreeOutput> = {
  slug: 'symmetric-tree-check',
  title: 'Symmetric Binary Tree Mirror',
  hook: 'Fold a binary tree down its center spine and check whether every left-right branch pair mirrors across the crease.',
  course: 'graphs-trees',
  difficulty: 'easy',
  stageKind: 'tree',
  intuition:
    'A tree is symmetric only when its left subtree is the mirror image of its right subtree. Instead of checking each node against its own sibling in isolation, pair outer children (a.left with b.right) and inner children (a.right with b.left) in a queue so every reflection across the center crease gets tested side by side.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(w)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'mirror-seven',
      label: 'Full Mirror (7 nodes)',
      input: {
        rootId: 'r',
        nodes: [
          n('r', '1', 'l', 'ri'), n('l', '2', 'll', 'lr'), n('ri', '2', 'rl', 'rr'),
          n('ll', '3'), n('lr', '4'), n('rl', '4'), n('rr', '3'),
        ],
      },
    },
    {
      id: 'value-mismatch',
      label: 'Value Mismatch (5 vs 4)',
      input: {
        rootId: 'r',
        nodes: [
          n('r', '1', 'l', 'ri'), n('l', '2', 'll', 'lr'), n('ri', '2', 'rl', 'rr'),
          n('ll', '3'), n('lr', '5'), n('rl', '4'), n('rr', '3'),
        ],
      },
    },
    {
      id: 'shape-mismatch',
      label: 'Shape Mismatch (Null vs 3)',
      input: {
        rootId: 'r',
        nodes: [
          n('r', '1', 'l', 'ri'), n('l', '2', undefined, 'lr'),
          n('ri', '2', undefined, 'rr'), n('lr', '3'), n('rr', '3'),
        ],
      },
    },
  ],
  generate(input) {
    const byId = new Map(input.nodes.map((node) => [node.id, node]));
    const steps: AnimationStep[] = [];
    const settled = new Set<string>([input.rootId]);
    const queue: [string | null, string | null][] = [];
    let checkedPairs = 0;

    const labelOf = (id: string | null | undefined) => (id ? (byId.get(id)?.label ?? id) : 'null');
    const formatQueue = () =>
      queue.length === 0 ? 'empty' : queue.map(([a, b]) => `(${labelOf(a)},${labelOf(b)})`).join(' ');

    const snapshot = (currentIds: Set<string>, mismatchIds: Set<string>, badges: Map<string, string>): TreeNodeView[] => {
      const queuedIds = new Set<string>();
      for (const [a, b] of queue) {
        if (a) queuedIds.add(a);
        if (b) queuedIds.add(b);
      }
      const views: TreeNodeView[] = [];
      const place = (id: string, x: number, depth: number, parentId?: string) => {
        const node = byId.get(id);
        if (!node) return;
        let state: GraphNodeState = 'unvisited';
        if (mismatchIds.has(id)) state = 'path';
        else if (currentIds.has(id)) state = 'current';
        else if (settled.has(id)) state = 'settled';
        else if (queuedIds.has(id)) state = 'frontier';

        views.push({ id: node.id, label: node.label, x, y: LEVEL_Y[depth] ?? 246, parentId, badge: badges.get(id), state });
        const dx = LEVEL_DX[depth] ?? 18;
        if (node.leftId) place(node.leftId, x - dx, depth + 1, node.id);
        if (node.rightId) place(node.rightId, x + dx, depth + 1, node.id);
      };
      place(input.rootId, 280, 0);
      return views;
    };

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      currentIds: Set<string>,
      mismatchIds: Set<string>,
      badges: Map<string, string>,
      aux: AuxItem[],
    ) => {
      steps.push({ title, caption, codeLine, scene: { kind: 'tree', nodes: snapshot(currentIds, mismatchIds, badges), aux } });
    };

    const root = byId.get(input.rootId);
    queue.push([root?.leftId ?? null, root?.rightId ?? null]);
    pushStep(
      `Anchor root ${labelOf(input.rootId)} on the center crease`,
      `Root ${labelOf(input.rootId)} sits on the mirror line itself, so seed the queue with its left and right children (${labelOf(root?.leftId)}, ${labelOf(root?.rightId)}).`,
      2, new Set(), new Set(), new Map([[input.rootId, 'spine']]),
      [{ label: 'Queue', value: formatQueue(), tone: 'highlight' }, { label: 'Pairs', value: '0' }],
    );

    while (queue.length > 0) {
      const [aId, bId] = queue.shift()!;
      if (!aId && !bId) continue;

      checkedPairs += 1;
      const aNode = aId ? byId.get(aId) : undefined;
      const bNode = bId ? byId.get(bId) : undefined;

      if (!aNode || !bNode || aNode.label !== bNode.label) {
        const bad = new Set<string>();
        const badges = new Map<string, string>();
        if (aNode) { bad.add(aNode.id); badges.set(aNode.id, !bNode ? 'no mirror' : '!='); }
        if (bNode) { bad.add(bNode.id); badges.set(bNode.id, !aNode ? 'no mirror' : '!='); }
        const reason = !aNode || !bNode
          ? `One branch holds ${aNode ? aNode.label : bNode!.label} while its reflection is empty (null).`
          : `Mirrored positions hold ${aNode.label} and ${bNode.label}, which do not match.`;
        pushStep(
          `Mismatch at (${labelOf(aId)}, ${labelOf(bId)})`,
          `${reason} Folding fails, so stop immediately and return false.`,
          6, new Set(), bad, badges,
          [{ label: 'Compare', value: `${labelOf(aId)} != ${labelOf(bId)}`, tone: 'highlight' }, { label: 'Pairs', value: String(checkedPairs) }, { label: 'Symmetric', value: 'false' }],
        );
        return { steps, output: { symmetric: false, checkedPairs, mismatchPair: [aNode?.label ?? null, bNode?.label ?? null] } };
      }

      const outer: [string | null, string | null] = [aNode.leftId ?? null, bNode.rightId ?? null];
      const inner: [string | null, string | null] = [aNode.rightId ?? null, bNode.leftId ?? null];
      if (outer[0] || outer[1]) queue.push(outer);
      if (inner[0] || inner[1]) queue.push(inner);

      const hasKids = Boolean(outer[0] || outer[1] || inner[0] || inner[1]);
      pushStep(
        `Pair (${aNode.label}, ${bNode.label}) mirrors cleanly`,
        hasKids
          ? `Both mirrored slots equal ${aNode.label}. Queue outer (${labelOf(outer[0])}, ${labelOf(outer[1])}) and inner (${labelOf(inner[0])}, ${labelOf(inner[1])}) pairs next.`
          : `Both leaf slots equal ${aNode.label} with no children beneath them, so this mirrored branch is verified.`,
        7, new Set([aNode.id, bNode.id]), new Set(),
        new Map([[aNode.id, `== ${bNode.label}`], [bNode.id, `== ${aNode.label}`]]),
        [{ label: 'Match', value: `${aNode.label} == ${bNode.label}`, tone: 'good' }, { label: 'Queue', value: formatQueue(), tone: queue.length > 0 ? 'highlight' : 'default' }, { label: 'Pairs', value: String(checkedPairs) }],
      );
      settled.add(aNode.id);
      settled.add(bNode.id);
    }

    pushStep(
      `Tree is symmetric (${checkedPairs} pairs verified)`,
      'Every outer and inner branch pair matched across the centerline, leaving the queue empty.',
      8, new Set(), new Set(), new Map([[input.rootId, 'mirror']]),
      [{ label: 'Pairs', value: String(checkedPairs), tone: 'good' }, { label: 'Symmetric', value: 'true', tone: 'good' }],
    );

    return { steps, output: { symmetric: true, checkedPairs, mismatchPair: null } };
  },
};
