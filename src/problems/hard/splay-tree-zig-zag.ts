import type {
  AnimationStep,
  AuxItem,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface SplayInput {
  keys: number[];
  queries: number[];
}

export interface SplayOutput {
  root: number | null;
  rotations: string[];
  preOrder: number[];
  maxDepth: number;
}

interface SplayNode {
  key: number;
  left: SplayNode | null;
  right: SplayNode | null;
  parent: SplayNode | null;
}

const PSEUDOCODE = [
  'walk BST to query (or last non-null node)',
  'while x.parent is not null:',
  '  p = x.parent; g = p.parent',
  '  if g is null: rotate(p) toward root  // Zig',
  '  else if sameSide(x, p): rotate(g); rotate(p)  // Zig-Zig',
  '  else: rotate(p); rotate(g)  // Zig-Zag',
  'return x as new root',
];

function buildBst(keys: number[]): SplayNode | null {
  let root: SplayNode | null = null;
  for (const key of keys) {
    const fresh: SplayNode = { key, left: null, right: null, parent: null };
    if (!root) { root = fresh; continue; }
    let cur = root;
    while (cur.key !== key) {
      if (key < cur.key) {
        if (!cur.left) { cur.left = fresh; fresh.parent = cur; break; }
        cur = cur.left;
      } else {
        if (!cur.right) { cur.right = fresh; fresh.parent = cur; break; }
        cur = cur.right;
      }
    }
  }
  return root;
}

function collectPreOrder(node: SplayNode | null, out: number[] = []): number[] {
  if (!node) return out;
  out.push(node.key);
  collectPreOrder(node.left, out);
  collectPreOrder(node.right, out);
  return out;
}

function computeMaxDepth(node: SplayNode | null, depth = 0): number {
  if (!node) return 0;
  return Math.max(depth, computeMaxDepth(node.left, depth + 1), computeMaxDepth(node.right, depth + 1));
}

function layoutTree(
  root: SplayNode | null,
  states: Record<number, GraphNodeState>,
  badges: Record<number, string> = {},
): TreeNodeView[] {
  const ordered: { node: SplayNode; parentId?: string; depth: number }[] = [];
  const walk = (node: SplayNode | null, parentId: string | undefined, depth: number) => {
    if (!node) return;
    const id = `n-${node.key}`;
    walk(node.left, id, depth + 1);
    ordered.push({ node, parentId, depth });
    walk(node.right, id, depth + 1);
  };
  walk(root, undefined, 0);
  const n = ordered.length;
  return ordered.map(({ node, parentId, depth }, rank) => ({
    id: `n-${node.key}`,
    label: String(node.key),
    x: n <= 1 ? 280 : Math.round(52 + (rank / (n - 1)) * 456),
    y: 52 + depth * 60,
    parentId,
    badge: badges[node.key],
    state: states[node.key] ?? 'settled',
  }));
}

export const splayTreeZigZag: ProblemDefinition<SplayInput, SplayOutput> = {
  slug: 'splay-tree-zig-zag',
  title: 'Splay Tree Zig-Zag Rotation',
  hook: 'Pull accessed keys to the root with Zig, Zig-Zig, and Zig-Zag rotations that cut deep paths in half.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'tree',
  intuition:
    'Instead of storing height or color bits, a splay tree restructures itself on every lookup by lifting the reached node straight to the root. ' +
    'For a bent zig-zag path, rotate the parent first and grandparent second; for a straight zig-zig line, rotate the grandparent first so long spines fold in half. ' +
    'Frequently touched keys stay shallow near the root, giving O(log n) amortized access time.',
  timeComplexity: 'O(log n) amortized',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    { id: 'zig-zag-classic', label: 'Zig-Zag + Zig (Find 25)', input: { keys: [40, 20, 50, 10, 30, 25], queries: [25] } },
    { id: 'zig-zig-spine', label: 'Zig-Zig Spine Halving (10, 30)', input: { keys: [50, 40, 30, 20, 10], queries: [10, 30] } },
    { id: 'zag-zag-miss', label: 'Zag-Zag on Miss (Query 35)', input: { keys: [10, 20, 30, 40], queries: [35] } },
  ],
  generate(input) {
    let root = buildBst(input.keys);
    const rotations: string[] = [];
    const steps: AnimationStep[] = [];

    const rotate = (p: SplayNode, dir: 'left' | 'right') => {
      const x = dir === 'right' ? p.left! : p.right!;
      const g = p.parent;
      if (dir === 'right') {
        p.left = x.right;
        if (x.right) x.right.parent = p;
        x.right = p;
      } else {
        p.right = x.left;
        if (x.left) x.left.parent = p;
        x.left = p;
      }
      p.parent = x;
      x.parent = g;
      if (!g) root = x;
      else if (g.left === p) g.left = x;
      else g.right = x;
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
        scene: { kind: 'tree', nodes: layoutTree(root, states, badges), aux },
      });
    };

    record(
      'Initial Unbalanced BST',
      `Start with keys [${input.keys.join(', ')}] and max depth ${computeMaxDepth(root)}. Next queries: ${input.queries.join(', ')}.`,
      1,
      {},
      root ? { [root.key]: 'root' } : {},
      [{ label: 'Queries', value: input.queries.join(', ') }, { label: 'Max Depth', value: String(computeMaxDepth(root)) }],
    );

    for (const q of input.queries) {
      if (!root) break;
      let cur: SplayNode | null = root;
      let last: SplayNode = root;
      const trail: number[] = [];
      while (cur) {
        last = cur;
        trail.push(cur.key);
        if (q === cur.key) break;
        cur = q < cur.key ? cur.left : cur.right;
      }

      const found = last.key === q;
      const searchSt: Record<number, GraphNodeState> = {};
      for (const k of trail) searchSt[k] = 'frontier';
      searchSt[last.key] = 'current';
      record(
        found ? `Locate ${q} at Depth ${trail.length - 1}` : `Miss ${q} — Splay Nearest Key ${last.key}`,
        found
          ? `Walked ${trail.join(' -> ')} to find ${q}. Pull ${q} up to the root so future lookups stay shallow.`
          : `${q} is absent after visiting ${trail.join(' -> ')}. Splay the last visited node (${last.key}) instead.`,
        1,
        searchSt,
        { [last.key]: found ? 'target' : 'splay' },
        [{ label: 'Query', value: String(q), tone: 'highlight' }, { label: 'Rotations', value: rotations.join(', ') || 'none' }],
      );

      const x = last;
      while (x.parent) {
        const p = x.parent;
        const g = p.parent;
        if (!g) {
          const isLeft = x === p.left;
          const kind = isLeft ? 'Zig' : 'Zag';
          rotate(p, isLeft ? 'right' : 'left');
          rotations.push(`${kind}@${x.key}`);
          record(
            `${kind}: Single ${isLeft ? 'Right' : 'Left'} Rotate at ${p.key}`,
            `${p.key} is the root, so one ${isLeft ? 'right' : 'left'} rotation lifts ${x.key} directly into the root slot.`,
            4,
            { [x.key]: 'path', [p.key]: 'frontier' },
            { [x.key]: 'root', [p.key]: kind },
            [{ label: 'Step', value: kind, tone: 'highlight' }, { label: 'Rotations', value: rotations.join(', ') }],
          );
          continue;
        }

        const xLeft = x === p.left;
        const pLeft = p === g.left;
        if (xLeft === pLeft) {
          const kind = xLeft ? 'Zig-Zig' : 'Zag-Zag';
          const dir = xLeft ? 'right' : 'left';
          rotate(g, dir);
          record(
            `${kind} (1/2): Rotate Grandparent ${g.key}`,
            `Both ${x.key} and ${p.key} lean ${xLeft ? 'left' : 'right'}. Rotate grandparent ${g.key} first so the long spine folds instead of staying linear.`,
            5,
            { [x.key]: 'current', [p.key]: 'frontier', [g.key]: 'frontier' },
            { [x.key]: 'up', [g.key]: 'g rot' },
            [{ label: 'Step', value: `${kind} 1/2`, tone: 'highlight' }, { label: 'Depth', value: String(computeMaxDepth(root)) }],
          );
          rotate(p, dir);
          rotations.push(`${kind}@${x.key}`);
          record(
            `${kind} (2/2): Rotate Parent ${p.key}`,
            `Now rotate parent ${p.key} ${dir} to lift ${x.key} two levels up above ${p.key} and ${g.key}.`,
            5,
            { [x.key]: x.parent ? 'current' : 'path', [p.key]: 'frontier', [g.key]: 'frontier' },
            { [x.key]: x.parent ? 'target' : 'root', [p.key]: kind },
            [{ label: 'Step', value: kind, tone: 'good' }, { label: 'Rotations', value: rotations.join(', ') }],
          );
        } else {
          const kind = xLeft ? 'Zag-Zig' : 'Zig-Zag';
          const firstDir = xLeft ? 'right' : 'left';
          const secondDir = xLeft ? 'left' : 'right';
          rotate(p, firstDir);
          record(
            `${kind} (1/2): Rotate Parent ${p.key}`,
            `${x.key} bends opposite to ${p.key} under ${g.key}. Rotate ${p.key} ${firstDir} first to straighten the elbow.`,
            6,
            { [x.key]: 'current', [p.key]: 'frontier', [g.key]: 'frontier' },
            { [x.key]: 'up', [p.key]: 'p rot' },
            [{ label: 'Step', value: `${kind} 1/2`, tone: 'highlight' }, { label: 'Depth', value: String(computeMaxDepth(root)) }],
          );
          rotate(g, secondDir);
          rotations.push(`${kind}@${x.key}`);
          record(
            `${kind} (2/2): Rotate Grandparent ${g.key}`,
            `Finish the double turn by rotating ${g.key} ${secondDir}, placing ${x.key} between ${p.key} and ${g.key}.`,
            6,
            { [x.key]: x.parent ? 'current' : 'path', [p.key]: 'frontier', [g.key]: 'frontier' },
            { [x.key]: x.parent ? 'target' : 'root', [g.key]: kind },
            [{ label: 'Step', value: kind, tone: 'good' }, { label: 'Rotations', value: rotations.join(', ') }],
          );
        }
      }
    }

    const maxDepth = computeMaxDepth(root);
    const preOrder = collectPreOrder(root);
    record(
      'Splay Complete',
      `Root is now ${root?.key ?? 'null'} with max depth ${maxDepth} after ${rotations.length} splay step(s).`,
      7,
      root ? { [root.key]: 'path' } : {},
      root ? { [root.key]: 'root' } : {},
      [
        { label: 'Root', value: String(root?.key ?? 'none'), tone: 'good' },
        { label: 'Max Depth', value: String(maxDepth), tone: 'good' },
        { label: 'Rotations', value: rotations.join(', ') || 'none' },
      ],
    );

    return { steps, output: { root: root ? root.key : null, rotations, preOrder, maxDepth } };
  },
};
