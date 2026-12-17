import type {
  AnimationStep,
  AuxItem,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface BstDeleteInput {
  keys: number[];
  target: number;
}

export interface BstDeleteOutput {
  deleted: number | null;
  caseKind: '0-child' | '1-child' | '2-child' | 'missing';
  successor: number | null;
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
  'walk BST comparing target with node.key',
  'if node has 0 children: unlink leaf from parent',
  'if node has 1 child: bypass node to its only child',
  'if node has 2 children: step right, then leftmost = succ',
  '  node.key = succ.key  // preserve BST order',
  '  splice out old succ (it has no left child)',
];

function buildBst(keys: number[]): BstNode | null {
  let root: BstNode | null = null;
  let nextUid = 1;
  for (const key of keys) {
    const fresh: BstNode = { uid: nextUid++, key, left: null, right: null };
    if (!root) {
      root = fresh;
      continue;
    }
    let cur = root;
    while (true) {
      if (key < cur.key) {
        if (!cur.left) { cur.left = fresh; break; }
        cur = cur.left;
      } else {
        if (!cur.right) { cur.right = fresh; break; }
        cur = cur.right;
      }
    }
  }
  return root;
}

function collectInOrder(node: BstNode | null, out: number[] = []): number[] {
  if (!node) return out;
  collectInOrder(node.left, out);
  out.push(node.key);
  collectInOrder(node.right, out);
  return out;
}

function collectLevelOrder(root: BstNode | null): number[] {
  if (!root) return [];
  const out: number[] = [];
  const queue: BstNode[] = [root];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    out.push(cur.key);
    if (cur.left) queue.push(cur.left);
    if (cur.right) queue.push(cur.right);
  }
  return out;
}

function layoutTree(
  root: BstNode | null,
  states: Map<number, GraphNodeState>,
  badges: Map<number, string>,
): TreeNodeView[] {
  const views: TreeNodeView[] = [];
  function visit(node: BstNode | null, parentId: string | undefined, minX: number, maxX: number, depth: number): void {
    if (!node) return;
    const x = Math.round((minX + maxX) / 2);
    const y = Math.min(232, 48 + depth * 60);
    const id = `n-${node.uid}`;
    views.push({
      id,
      label: String(node.key),
      x,
      y,
      parentId,
      badge: badges.get(node.uid),
      state: states.get(node.uid) ?? 'unvisited',
    });
    visit(node.left, id, minX, x, depth + 1);
    visit(node.right, id, x, maxX, depth + 1);
  }
  visit(root, undefined, 48, 512, 0);
  return views;
}

export const bstDeleteSuccessor: ProblemDefinition<BstDeleteInput, BstDeleteOutput> = {
  slug: 'bst-delete-successor',
  title: 'BST Delete & In-Order Successor',
  hook: 'Delete a leaf, single-child, or two-child node from a binary search tree by promoting its smallest right-subtree key.',
  course: 'graphs-trees',
  difficulty: 'medium',
  stageKind: 'tree',
  intuition:
    'Removing a leaf or a node with one child simply links the parent past it. A two-child node cannot just vanish without leaving two loose subtrees, so step one branch right and slide all the way left to find its in-order successor—the closest larger key. Because that successor has no left child, copying its value up and splicing out its old slot preserves strict BST ordering.',
  timeComplexity: 'O(h)',
  spaceComplexity: 'O(1) iterative',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'two-children-root',
      label: 'Delete 20 (2 Children + Right Subtree)',
      input: { keys: [20, 10, 30, 5, 15, 25, 35, 27], target: 20 },
    },
    {
      id: 'one-child-splice',
      label: 'Delete 12 (1-Child Bypass)',
      input: { keys: [18, 12, 26, 8, 22, 30, 10], target: 12 },
    },
    {
      id: 'leaf-unlink',
      label: 'Delete 14 (Leaf Unlink)',
      input: { keys: [16, 10, 24, 6, 14, 20, 28], target: 14 },
    },
  ],
  generate(input) {
    let root = buildBst(input.keys);
    const steps: AnimationStep[] = [];
    const target = input.target;

    const record = (
      title: string,
      caption: string,
      codeLine: number,
      states: Map<number, GraphNodeState>,
      badges: Map<number, string>,
      aux: AuxItem[],
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'tree',
          nodes: layoutTree(root, states, badges),
          aux: [{ label: 'Target', value: String(target) }, ...aux],
        },
      });
    };

    const replaceChild = (parent: BstNode | null, oldNode: BstNode, nextChild: BstNode | null) => {
      if (!parent) root = nextChild;
      else if (parent.left === oldNode) parent.left = nextChild;
      else parent.right = nextChild;
    };

    record(
      `Locate Target ${target}`,
      `Begin at the root and compare keys against ${target} to find the node to delete.`,
      1,
      new Map(),
      new Map(),
      [{ label: 'In-Order', value: collectInOrder(root).join(', ') }],
    );

    let parent: BstNode | null = null;
    let cur = root;
    const trail = new Set<number>();

    while (cur && cur.key !== target) {
      trail.add(cur.uid);
      const goLeft = target < cur.key;
      const st = new Map<number, GraphNodeState>();
      const bg = new Map<number, string>();
      for (const uid of trail) st.set(uid, 'settled');
      st.set(cur.uid, 'current');
      bg.set(cur.uid, goLeft ? '< go L' : '> go R');
      record(
        `Compare ${target} vs ${cur.key}`,
        `${target} is ${goLeft ? 'smaller' : 'larger'} than ${cur.key}, so move down the ${goLeft ? 'left' : 'right'} branch.`,
        1,
        st,
        bg,
        [{ label: 'Step', value: `${cur.key} → ${goLeft ? 'left' : 'right'}` }],
      );
      parent = cur;
      cur = goLeft ? cur.left : cur.right;
    }

    if (!cur) {
      const st = new Map<number, GraphNodeState>();
      for (const uid of trail) st.set(uid, 'settled');
      record(
        `Target ${target} Not Found`,
        `Reached null without finding ${target}; tree stays unchanged.`,
        1,
        st,
        new Map(),
        [{ label: 'Result', value: 'Missing', tone: 'highlight' }],
      );
      return {
        steps,
        output: { deleted: null, caseKind: 'missing', successor: null, inOrder: collectInOrder(root), levelOrder: collectLevelOrder(root) },
      };
    }

    const foundStates = new Map<number, GraphNodeState>();
    for (const uid of trail) foundStates.set(uid, 'settled');
    foundStates.set(cur.uid, 'current');
    const childCount = (cur.left ? 1 : 0) + (cur.right ? 1 : 0);
    record(
      `Found ${cur.key} (${childCount}-child case)`,
      childCount === 0
        ? `${cur.key} has no children, so it can be unlinked cleanly as a leaf.`
        : childCount === 1
          ? `${cur.key} has a single child; we can splice around it directly.`
          : `${cur.key} has two children, so we need its in-order successor from the right subtree.`,
      childCount === 0 ? 2 : childCount === 1 ? 3 : 4,
      foundStates,
      new Map([[cur.uid, 'delete']]),
      [{ label: 'Case', value: `${childCount} child`, tone: 'highlight' }],
    );

    let caseKind: BstDeleteOutput['caseKind'] = '0-child';
    let successorKey: number | null = null;
    let highlightUid: number | null = null;

    if (!cur.left && !cur.right) {
      caseKind = '0-child';
      replaceChild(parent, cur, null);
    } else if (!cur.left || !cur.right) {
      caseKind = '1-child';
      const onlyChild = cur.left ?? cur.right!;
      highlightUid = onlyChild.uid;
      const bypassStates = new Map<number, GraphNodeState>([
        [cur.uid, 'current'],
        [onlyChild.uid, 'frontier'],
      ]);
      record(
        `Bypass ${cur.key} → ${onlyChild.key}`,
        `Point ${parent ? parent.key : 'root'} directly to ${cur.key}'s sole child ${onlyChild.key}, lifting that entire subtree up.`,
        3,
        bypassStates,
        new Map([[cur.uid, 'drop'], [onlyChild.uid, 'lift']]),
        [{ label: 'Promote', value: String(onlyChild.key), tone: 'good' }],
      );
      replaceChild(parent, cur, onlyChild);
    } else {
      caseKind = '2-child';
      let succParent = cur;
      let succ = cur.right;
      const searchSt = new Map<number, GraphNodeState>([
        [cur.uid, 'current'],
        [succ.uid, 'frontier'],
      ]);
      record(
        `Step Right to ${succ.key}`,
        `Every key in ${cur.key}'s right subtree is larger than ${cur.key}. Now slide left as far as possible to find the smallest one.`,
        4,
        searchSt,
        new Map([[cur.uid, 'slot'], [succ.uid, 'right']]),
        [{ label: 'Walk', value: `right → ${succ.key}` }],
      );

      while (succ.left) {
        succParent = succ;
        succ = succ.left;
        const walkSt = new Map<number, GraphNodeState>([
          [cur.uid, 'current'],
          [succParent.uid, 'settled'],
          [succ.uid, 'frontier'],
        ]);
        record(
          `Slide Left to ${succ.key}`,
          `${succ.key} is smaller than ${succParent.key} yet still larger than ${cur.key}; keep checking left until null.`,
          4,
          walkSt,
          new Map([[cur.uid, 'slot'], [succ.uid, succ.left ? 'left' : 'succ']]),
          [{ label: 'Candidate', value: String(succ.key) }],
        );
      }

      successorKey = succ.key;
      cur.key = succ.key;
      highlightUid = cur.uid;

      const copySt = new Map<number, GraphNodeState>([
        [cur.uid, 'path'],
        [succ.uid, 'current'],
      ]);
      if (succ.right) copySt.set(succ.right.uid, 'frontier');
      const copyBg = new Map<number, string>([
        [cur.uid, `=${succ.key}`],
        [succ.uid, 'splice'],
      ]);
      if (succ.right) copyBg.set(succ.right.uid, 'lift');
      record(
        `Copy Successor ${succ.key} Up`,
        `Replace ${target} with ${succ.key}. Left keys stay < ${succ.key} and remaining right keys stay > ${succ.key}. Next, splice out the old ${succ.key} node.`,
        5,
        copySt,
        copyBg,
        [{ label: 'Successor', value: String(succ.key), tone: 'good' }],
      );

      replaceChild(succParent, succ, succ.right);
    }

    const finalInOrder = collectInOrder(root);
    const finalLevelOrder = collectLevelOrder(root);
    const finalSt = new Map<number, GraphNodeState>();
    const collectAll = (n: BstNode | null) => {
      if (!n) return;
      finalSt.set(n.uid, n.uid === highlightUid ? 'path' : 'settled');
      collectAll(n.left);
      collectAll(n.right);
    };
    collectAll(root);

    record(
      `Deleted ${target} (BST Order Intact)`,
      `Splicing complete. In-order traversal [${finalInOrder.join(', ')}] remains strictly sorted.`,
      6,
      finalSt,
      highlightUid ? new Map([[highlightUid, 'end']]) : new Map(),
      [
        { label: 'In-Order', value: finalInOrder.join(', '), tone: 'good' },
        { label: 'Nodes', value: String(finalInOrder.length), tone: 'good' },
      ],
    );

    return {
      steps,
      output: {
        deleted: target,
        caseKind,
        successor: successorKey,
        inOrder: finalInOrder,
        levelOrder: finalLevelOrder,
      },
    };
  },
};
