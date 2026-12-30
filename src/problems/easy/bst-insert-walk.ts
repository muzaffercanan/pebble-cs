import type {
  AnimationStep,
  AuxItem,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface BstInsertInput {
  keys: number[];
  insertKey: number;
}

export interface BstInsertOutput {
  inserted: boolean;
  comparisons: number;
  parentKey: number | null;
  side: 'root' | 'left' | 'right' | 'duplicate';
  inOrder: number[];
  levelOrder: number[];
}

interface BstNode {
  uid: number;
  key: number;
  left: BstNode | null;
  right: BstNode | null;
}

const PSEUDOCODE = [
  'if root is null: return new Node(key)',
  'curr = root; parent = null',
  'while curr is not null:',
  '  parent = curr',
  '  if key == curr.key: return root  // skip duplicate',
  '  curr = (key < curr.key) ? curr.left : curr.right',
  'if key < parent.key: parent.left = new Node(key)',
  'else: parent.right = new Node(key)',
];

function buildBst(keys: number[]): { root: BstNode | null; nextUid: number } {
  let root: BstNode | null = null;
  let nextUid = 1;
  for (const key of keys) {
    const fresh: BstNode = { uid: nextUid++, key, left: null, right: null };
    if (!root) { root = fresh; continue; }
    let cur = root;
    while (cur.key !== key) {
      if (key < cur.key) {
        if (!cur.left) { cur.left = fresh; break; }
        cur = cur.left;
      } else {
        if (!cur.right) { cur.right = fresh; break; }
        cur = cur.right;
      }
    }
  }
  return { root, nextUid };
}

function collectInOrder(node: BstNode | null, out: number[] = []): number[] {
  if (!node) return out;
  collectInOrder(node.left, out);
  out.push(node.key);
  collectInOrder(node.right, out);
  return out;
}

function collectLevelOrder(root: BstNode | null): number[] {
  const out: number[] = [];
  for (const q = root ? [root] : []; q.length > 0;) {
    const cur = q.shift()!;
    out.push(cur.key);
    if (cur.left) q.push(cur.left);
    if (cur.right) q.push(cur.right);
  }
  return out;
}

function layoutTree(root: BstNode | null, states: Map<number, GraphNodeState>, badges: Map<number, string>): TreeNodeView[] {
  const views: TreeNodeView[] = [];
  const visit = (node: BstNode | null, parentId: string | undefined, minX: number, maxX: number, depth: number) => {
    if (!node) return;
    const x = Math.round((minX + maxX) / 2);
    const id = `n-${node.uid}`;
    views.push({ id, label: String(node.key), x, y: Math.min(232, 48 + depth * 60), parentId, badge: badges.get(node.uid), state: states.get(node.uid) ?? 'unvisited' });
    visit(node.left, id, minX, x, depth + 1);
    visit(node.right, id, x, maxX, depth + 1);
  };
  visit(root, undefined, 48, 512, 0);
  return views;
}

export const bstInsertWalk: ProblemDefinition<BstInsertInput, BstInsertOutput> = {
  slug: 'bst-insert-walk',
  title: 'Binary Search Tree Insert',
  hook: 'Steer a new key left or right down the signposts until it lands in the first open leaf slot.',
  course: 'graphs-trees',
  difficulty: 'easy',
  stageKind: 'tree',
  intuition:
    'A new key never shoves existing nodes out of the way in a plain BST—it follows the same left-smaller, right-bigger comparisons as a lookup until it hits an empty child pointer. Attaching the new leaf right at that missing edge keeps every ancestor in strict sorted order. If the key matches a node along the walk, insertion stops so duplicates do not sneak in.',
  timeComplexity: 'O(h)',
  spaceComplexity: 'O(1) iterative',
  pseudocode: PSEUDOCODE,
  presets: [
    { id: 'balanced-right-leaf', label: 'Insert 17 into Balanced BST', input: { keys: [20, 10, 30, 5, 15, 25, 35], insertKey: 17 } },
    { id: 'duplicate-skip', label: 'Duplicate Key 25 (Skip)', input: { keys: [20, 10, 30, 5, 15, 25, 35], insertKey: 25 } },
    { id: 'skewed-left-append', label: 'Skewed Left Spine (Insert 5)', input: { keys: [30, 20, 10], insertKey: 5 } },
  ],
  generate(input) {
    const { insertKey } = input;
    const built = buildBst(input.keys);
    let root = built.root;
    const steps: AnimationStep[] = [];

    const record = (title: string, caption: string, codeLine: number, states: Map<number, GraphNodeState>, badges: Map<number, string>, aux: AuxItem[]) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: { kind: 'tree', nodes: layoutTree(root, states, badges), aux: [{ label: 'New Key', value: String(insertKey), tone: 'highlight' }, ...aux] },
      });
    };

    record(
      `Start Insert for Key ${insertKey}`,
      root ? `Begin at root ${root.key} and steer ${insertKey} left or right until an empty slot appears.` : `Tree is empty, so ${insertKey} becomes the root.`,
      root ? 2 : 1, new Map(), new Map(),
      [{ label: 'Comparisons', value: '0' }, { label: 'In-Order', value: collectInOrder(root).join(', ') || 'empty' }],
    );

    if (!root) {
      root = { uid: built.nextUid, key: insertKey, left: null, right: null };
      record(`Place ${insertKey} as Root`, `Allocated ${insertKey} at the root because no nodes existed yet.`, 1, new Map([[root.uid, 'path']]), new Map([[root.uid, 'new']]), [{ label: 'Inserted', value: `${insertKey} (root)`, tone: 'good' }]);
      return { steps, output: { inserted: true, comparisons: 0, parentKey: null, side: 'root', inOrder: [insertKey], levelOrder: [insertKey] } };
    }

    let cur: BstNode | null = root;
    let parent: BstNode = root;
    let comparisons = 0;
    const trail: number[] = [];

    while (cur) {
      comparisons += 1;
      trail.push(cur.uid);
      const st = new Map<number, GraphNodeState>(trail.map((uid) => [uid, 'settled']));
      const bg = new Map<number, string>();
      st.set(cur.uid, 'current');

      if (insertKey === cur.key) {
        for (const uid of trail) st.set(uid, 'path');
        bg.set(cur.uid, 'dup');
        record(
          `Key ${insertKey} Already Exists — Skip`,
          `${insertKey} equals node ${cur.key}, so stop without adding a duplicate leaf.`,
          5, st, bg,
          [{ label: 'Comparisons', value: String(comparisons) }, { label: 'Result', value: 'Duplicate skipped', tone: 'highlight' }],
        );
        return {
          steps,
          output: { inserted: false, comparisons, parentKey: cur === root ? null : parent.key, side: 'duplicate', inOrder: collectInOrder(root), levelOrder: collectLevelOrder(root) },
        };
      }

      const goLeft: boolean = insertKey < cur.key;
      const nextNode: BstNode | null = goLeft ? cur.left : cur.right;
      bg.set(cur.uid, goLeft ? (nextNode ? '< go L' : 'open L') : (nextNode ? '> go R' : 'open R'));

      record(
        `${insertKey} ${goLeft ? '<' : '>'} ${cur.key}: Branch ${goLeft ? 'Left' : 'Right'}`,
        nextNode
          ? `${insertKey} is ${goLeft ? 'smaller' : 'larger'} than ${cur.key}, so rule out the ${goLeft ? 'right' : 'left'} subtree and step to ${nextNode.key}.`
          : `${insertKey} is ${goLeft ? 'smaller' : 'larger'} than ${cur.key}, and its ${goLeft ? 'left' : 'right'} child slot is empty—found our landing spot.`,
        6, st, bg,
        [{ label: 'Comparisons', value: String(comparisons) }, { label: 'Next', value: nextNode ? String(nextNode.key) : `${cur.key}.${goLeft ? 'left' : 'right'} = null` }],
      );

      parent = cur;
      cur = nextNode;
    }

    const side: 'left' | 'right' = insertKey < parent.key ? 'left' : 'right';
    const fresh: BstNode = { uid: built.nextUid, key: insertKey, left: null, right: null };
    if (side === 'left') parent.left = fresh;
    else parent.right = fresh;

    const finalSt = new Map<number, GraphNodeState>(trail.map((uid) => [uid, 'path']));
    finalSt.set(fresh.uid, 'path');
    const inOrder = collectInOrder(root);

    record(
      `Attach ${insertKey} as ${parent.key}.${side}`,
      `Link ${insertKey} onto ${parent.key}'s open ${side} edge. In-order walk [${inOrder.join(', ')}] stays strictly sorted.`,
      side === 'left' ? 7 : 8, finalSt, new Map([[fresh.uid, 'new']]),
      [{ label: 'Placed', value: `${parent.key}.${side}`, tone: 'good' }, { label: 'In-Order', value: inOrder.join(', '), tone: 'good' }],
    );

    return {
      steps,
      output: { inserted: true, comparisons, parentKey: parent.key, side, inOrder, levelOrder: collectLevelOrder(root) },
    };
  },
};
