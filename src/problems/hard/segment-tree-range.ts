import type { AnimationStep, AuxItem, GraphNodeState, ProblemDefinition, TreeNodeView } from '../../engine/types';

export type SegOp =
  | { type: 'query'; l: number; r: number }
  | { type: 'update'; index: number; value: number };

export interface SegTreeInput {
  values: number[];
  ops: SegOp[];
}

export interface SegTreeOutput {
  queryResults: number[];
  finalLeaves: number[];
  rootSum: number;
}

interface SegNode {
  id: string;
  l: number;
  r: number;
  sum: number;
  left: SegNode | null;
  right: SegNode | null;
  x: number;
  y: number;
}

const PSEUDOCODE = [
  'build(l, r): sum = left.sum + right.sum',
  'query(node, ql, qr):',
  '  if node.r < ql or node.l > qr: return 0  // disjoint',
  '  if ql <= node.l and node.r <= qr: return node.sum  // full cover',
  '  return query(left, ql, qr) + query(right, ql, qr)',
  'update(node, idx, val):',
  '  if node.l == node.r: node.sum = val; return',
  '  descend to child containing idx; node.sum = left.sum + right.sum',
];

function buildSegTree(values: number[]): SegNode {
  const stepX = (528 - 32) / Math.max(1, values.length);
  function make(l: number, r: number, depth: number, id: string): SegNode {
    const y = 48 + depth * 64;
    if (l === r) {
      return { id, l, r, sum: values[l], left: null, right: null, x: Math.round(32 + (l + 0.5) * stepX), y };
    }
    const mid = Math.floor((l + r) / 2);
    const left = make(l, mid, depth + 1, `${id}L`);
    const right = make(mid + 1, r, depth + 1, `${id}R`);
    return { id, l, r, sum: left.sum + right.sum, left, right, x: Math.round((left.x + right.x) / 2), y };
  }
  return make(0, values.length - 1, 0, 'n');
}

function renderTree(root: SegNode, states: Map<string, GraphNodeState>, hideInternal = false): TreeNodeView[] {
  const out: TreeNodeView[] = [];
  function visit(node: SegNode, parentId?: string): void {
    const isLeaf = node.l === node.r;
    out.push({
      id: node.id,
      label: hideInternal && !isLeaf ? '?' : String(node.sum),
      x: node.x, y: node.y, parentId,
      badge: isLeaf ? `[${node.l}]` : `[${node.l}..${node.r}]`,
      state: states.get(node.id) ?? 'unvisited',
    });
    if (node.left) visit(node.left, node.id);
    if (node.right) visit(node.right, node.id);
  }
  visit(root);
  return out;
}

export const segmentTreeRange: ProblemDefinition<SegTreeInput, SegTreeOutput> = {
  slug: 'segment-tree-range',
  title: 'Segment Tree Range Sum & Update',
  hook: 'Cache subarray sums inside a binary interval tree so both range queries and point updates finish in O(log n) steps.',
  course: 'algorithms-dsa',
  difficulty: 'hard',
  stageKind: 'tree',
  intuition:
    'A plain prefix-sum array answers range queries in O(1) but breaks on updates, while a raw array updates in O(1) but scans linearly on queries. A segment tree splits the index range in half recursively so every node stores the sum of its slice [l..r]. Queries grab whole matching subtrees at once, and updates only refresh the single root-to-leaf spine.',
  timeComplexity: 'O(log n) per op',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'query-update-requery',
      label: 'Query, Update, Re-Query (6 elems)',
      input: { values: [2, 5, 1, 4, 9, 3], ops: [{ type: 'query', l: 1, r: 4 }, { type: 'update', index: 2, value: 8 }, { type: 'query', l: 1, r: 4 }] },
    },
    {
      id: 'power-of-two-8',
      label: 'Exact Subtree Hits (8 elems)',
      input: { values: [3, 1, 4, 1, 5, 9, 2, 6], ops: [{ type: 'query', l: 2, r: 7 }, { type: 'update', index: 5, value: 2 }, { type: 'query', l: 0, r: 5 }] },
    },
    {
      id: 'single-leaf-edge',
      label: 'Edge & Single-Leaf Queries (4 elems)',
      input: { values: [7, 2, 6, 4], ops: [{ type: 'query', l: 0, r: 0 }, { type: 'update', index: 0, value: 11 }, { type: 'query', l: 0, r: 2 }] },
    },
  ],
  generate(input) {
    const leaves = [...input.values];
    const root = buildSegTree(leaves);
    const steps: AnimationStep[] = [];
    const queryResults: number[] = [];

    const pushStep = (title: string, caption: string, codeLine: number, states: Map<string, GraphNodeState>, aux: AuxItem[], hideInternal = false) => {
      steps.push({ title, caption, codeLine, scene: { kind: 'tree', nodes: renderTree(root, states, hideInternal), aux } });
    };

    const leafInitStates = new Map<string, GraphNodeState>();
    const markLeaves = (node: SegNode) => {
      if (node.l === node.r) leafInitStates.set(node.id, 'frontier');
      else { if (node.left) markLeaves(node.left); if (node.right) markLeaves(node.right); }
    };
    markLeaves(root);
    pushStep(
      'Place Input Values as Leaves',
      `Arrange [${leaves.join(', ')}] at the bottom of the interval tree; internal nodes wait for bottom-up sums.`,
      1, leafInitStates, [{ label: 'Array', value: leaves.join(', ') }, { label: 'Phase', value: 'Build' }], true,
    );
    pushStep(
      `Build Sums Bottom-Up (Root = ${root.sum})`,
      'Combine left.sum + right.sum up to the root so each node caches the total of its index span.',
      1, new Map([[root.id, 'settled']]), [{ label: 'Root Sum', value: String(root.sum), tone: 'good' }, { label: 'Leaves', value: String(leaves.length) }],
    );

    for (const op of input.ops) {
      if (op.type === 'query') {
        const { l: ql, r: qr } = op;
        const states = new Map<string, GraphNodeState>();
        const taken: string[] = [];
        let acc = 0;

        const runQuery = (node: SegNode): number => {
          const range = `[${node.l}..${node.r}]`;
          if (node.r < ql || node.l > qr) {
            states.set(node.id, 'current');
            pushStep(
              `Prune ${range} (Disjoint)`,
              `${range} sits completely outside [${ql}..${qr}], so skip its subtree immediately.`,
              3, new Map(states), [{ label: 'Query', value: `[${ql}..${qr}]` }, { label: 'Running Sum', value: String(acc) }, { label: 'Action', value: `Skip ${range}` }],
            );
            states.delete(node.id);
            return 0;
          }
          if (ql <= node.l && node.r <= qr) {
            acc += node.sum;
            taken.push(`${range}=${node.sum}`);
            states.set(node.id, 'settled');
            pushStep(
              `Take ${range} = ${node.sum}`,
              `${range} fits completely inside [${ql}..${qr}]. Add cached sum ${node.sum} in O(1) without descending.`,
              4, new Map(states), [{ label: 'Query', value: `[${ql}..${qr}]`, tone: 'highlight' }, { label: 'Running Sum', value: String(acc), tone: 'good' }],
            );
            return node.sum;
          }
          states.set(node.id, 'path');
          pushStep(
            `Split ${range} (Partial Overlap)`,
            `${range} overlaps [${ql}..${qr}] only partially, so branch into both children.`,
            5, new Map(states), [{ label: 'Query', value: `[${ql}..${qr}]` }, { label: 'Running Sum', value: String(acc) }, { label: 'At', value: range }],
          );
          const total = runQuery(node.left!) + runQuery(node.right!);
          states.delete(node.id);
          return total;
        };

        const ans = runQuery(root);
        queryResults.push(ans);
        pushStep(
          `Query [${ql}..${qr}] = ${ans}`,
          `Summed ${taken.length} disjoint interval node(s) (${taken.join(' + ')}) to answer [${ql}..${qr}] = ${ans}.`,
          4, new Map(states), [{ label: 'Query', value: `[${ql}..${qr}]`, tone: 'good' }, { label: 'Answer', value: String(ans), tone: 'good' }, { label: 'Nodes', value: String(taken.length) }],
        );
      } else {
        const { index, value } = op;
        const oldVal = leaves[index];
        leaves[index] = value;
        const spine: SegNode[] = [];
        let cur: SegNode | null = root;
        while (cur) {
          spine.push(cur);
          if (cur.l === cur.r) break;
          cur = index <= Math.floor((cur.l + cur.r) / 2) ? cur.left : cur.right;
        }
        const leaf = spine[spine.length - 1];
        leaf.sum = value;

        const leafStates = new Map<string, GraphNodeState>(spine.slice(0, -1).map((n) => [n.id, 'path']));
        leafStates.set(leaf.id, 'current');
        pushStep(
          `Update Leaf [${index}]: ${oldVal} → ${value}`,
          `Follow the single spine down to leaf [${index}] and replace ${oldVal} with ${value}.`,
          7, leafStates, [{ label: 'Update', value: `A[${index}] = ${value}`, tone: 'highlight' }, { label: 'Delta', value: `${value - oldVal >= 0 ? '+' : ''}${value - oldVal}` }],
        );

        const pullStates = new Map<string, GraphNodeState>([[leaf.id, 'settled']]);
        for (let i = spine.length - 2; i >= 0; i--) {
          const anc = spine[i];
          anc.sum = anc.left!.sum + anc.right!.sum;
          pullStates.set(anc.id, 'current');
          pushStep(
            `Refresh [${anc.l}..${anc.r}] = ${anc.sum}`,
            `Pull up ${anc.left!.sum} + ${anc.right!.sum} = ${anc.sum} along the ancestor spine.`,
            8, new Map(pullStates), [{ label: 'Update', value: `A[${index}] = ${value}` }, { label: `[${anc.l}..${anc.r}]`, value: String(anc.sum), tone: 'good' }],
          );
          pullStates.set(anc.id, 'settled');
        }
      }
    }

    pushStep(
      `All Operations Complete (Root = ${root.sum})`,
      `Finished ${input.ops.length} operations; query answers are [${queryResults.join(', ')}] and final array is [${leaves.join(', ')}].`,
      1, new Map([[root.id, 'settled']]), [{ label: 'Queries', value: queryResults.join(', '), tone: 'good' }, { label: 'Root Sum', value: String(root.sum), tone: 'good' }],
    );

    return { steps, output: { queryResults, finalLeaves: leaves, rootSum: root.sum } };
  },
};
