import type {
  AnimationStep,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface BPlusTreeInput {
  maxKeys: number;
  keys: number[];
}

export interface BPlusTreeOutput {
  rootKeys: number[];
  height: number;
  leafCount: number;
}

interface BPNode {
  id: string;
  isLeaf: boolean;
  keys: number[];
  children: BPNode[];
}

function layoutBPlusTree(
  root: BPNode,
  stateOf: (id: string) => GraphNodeState,
  badgeOf: (node: BPNode, isRoot: boolean) => string,
): TreeNodeView[] {
  const leaves: BPNode[] = [];
  let maxDepth = 0;

  const walk = (node: BPNode, depth: number) => {
    if (depth > maxDepth) maxDepth = depth;
    if (node.isLeaf) {
      leaves.push(node);
      return;
    }
    for (const child of node.children) walk(child, depth + 1);
  };
  walk(root, 0);

  const leafX = new Map<string, number>();
  leaves.forEach((leaf, idx) => {
    const x =
      leaves.length === 1
        ? 280
        : Math.round(80 + (idx * 400) / (leaves.length - 1));
    leafX.set(leaf.id, x);
  });

  const stepY = maxDepth === 0 ? 0 : Math.min(76, Math.floor(160 / maxDepth));
  const views: TreeNodeView[] = [];

  const place = (node: BPNode, depth: number, parentId?: string): number => {
    let x: number;
    if (node.isLeaf) {
      x = leafX.get(node.id) ?? 280;
    } else {
      const xs = node.children.map((ch) => place(ch, depth + 1, node.id));
      x = Math.round((xs[0] + xs[xs.length - 1]) / 2);
    }
    views.push({
      id: node.id,
      label: node.keys.join('|'),
      x,
      y: 65 + depth * stepY,
      parentId,
      badge: badgeOf(node, depth === 0),
      state: stateOf(node.id),
    });
    return x;
  };

  place(root, 0);
  return views;
}

export const bPlusTreeSplit: ProblemDefinition<BPlusTreeInput, BPlusTreeOutput> = {
  slug: 'b-plus-tree-split',
  title: 'Database B+ Tree Node Split',
  hook: 'Keep database index lookups flat by splitting overflowing pages and promoting separator keys upward.',
  course: 'databases',
  difficulty: 'hard',
  stageKind: 'tree',
  intuition:
    'Every record key lives in the bottom leaf pages, while upper internal nodes store only routing keys. When a leaf exceeds its capacity, split it in half and copy the right half’s first key up into the parent so range scans stay intact. If an internal node overflows, push its middle key up—growing a new root only when the root itself splits.',
  timeComplexity: 'O(log_B n)',
  spaceComplexity: 'O(n)',
  pseudocode: [
    'walk down routing keys to target leaf page',
    'insert key into leaf in sorted order',
    'if leaf.keys.length > maxKeys:',
    '  split leaf into left & right; copy right[0] up',
    'while parent.keys.length > maxKeys:',
    '  split internal node; push middle key up',
    'if root splits: allocate new root (height + 1)',
  ],
  presets: [
    {
      id: 'cascade-root-split',
      label: 'Cascade Root Split',
      input: {
        maxKeys: 2,
        keys: [10, 20, 30, 40, 50, 60, 70],
      },
    },
    {
      id: 'mixed-inserts',
      label: 'Mixed Key Inserts',
      input: {
        maxKeys: 2,
        keys: [25, 10, 40, 15, 5],
      },
    },
  ],
  generate(input) {
    const steps: AnimationStep[] = [];
    let nextId = 1;
    const makeNode = (isLeaf: boolean, keys: number[], children: BPNode[] = []): BPNode => ({
      id: `n-${nextId++}`,
      isLeaf,
      keys,
      children,
    });

    let root: BPNode = makeNode(true, []);

    const getHeight = (node: BPNode): number =>
      node.isLeaf ? 1 : 1 + getHeight(node.children[0]);

    const countLeaves = (node: BPNode): number =>
      node.isLeaf ? 1 : node.children.reduce((acc, c) => acc + countLeaves(c), 0);

    const snapshot = (
      title: string,
      caption: string,
      codeLine: number,
      highlightIds: Set<string>,
      settledIds: Set<string> = new Set(),
      overflowId?: string,
    ) => {
      const nodes = layoutBPlusTree(
        root,
        (id) => {
          if (id === overflowId || highlightIds.has(id)) return 'current';
          if (settledIds.has(id)) return 'path';
          return 'settled';
        },
        (node, isRoot) => {
          if (node.id === overflowId) return 'full!';
          if (isRoot && node.isLeaf) return 'root/leaf';
          if (isRoot) return 'root';
          return node.isLeaf ? 'leaf' : 'idx';
        },
      );
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'tree',
          nodes,
          aux: [
            { label: 'Max Keys/Page', value: String(input.maxKeys) },
            { label: 'Height', value: String(getHeight(root)) },
            { label: 'Leaves', value: String(countLeaves(root)) },
          ],
        },
      });
    };

    for (const key of input.keys) {
      const path: { node: BPNode; childIdx: number }[] = [];
      let curr = root;
      while (!curr.isLeaf) {
        let idx = 0;
        while (idx < curr.keys.length && key >= curr.keys[idx]) idx++;
        path.push({ node: curr, childIdx: idx });
        curr = curr.children[idx];
      }

      curr.keys.push(key);
      curr.keys.sort((a, b) => a - b);

      const overflow = curr.keys.length > input.maxKeys;
      snapshot(
        `Insert key ${key}`,
        overflow
          ? `Placed ${key} into leaf [${curr.keys.join('|')}], exceeding max capacity ${input.maxKeys}.`
          : `Placed ${key} in sorted order inside leaf [${curr.keys.join('|')}].`,
        overflow ? 3 : 2,
        new Set([curr.id]),
        new Set(),
        overflow ? curr.id : undefined,
      );

      if (!overflow) continue;

      const splitAt = Math.ceil(curr.keys.length / 2);
      const rightLeaf = makeNode(true, curr.keys.splice(splitAt));
      let promotedKey = rightLeaf.keys[0];
      let rightChild: BPNode = rightLeaf;
      let leftChild: BPNode = curr;

      if (path.length === 0) {
        root = makeNode(false, [promotedKey], [leftChild, rightChild]);
        snapshot(
          `Split leaf, new root [${promotedKey}]`,
          `Split into [${leftChild.keys.join('|')}] and [${rightChild.keys.join('|')}], copying ${promotedKey} up to a new root.`,
          4,
          new Set([root.id]),
          new Set([leftChild.id, rightChild.id]),
        );
        continue;
      }

      let isLeafSplit = true;
      while (path.length > 0) {
        const { node: parent, childIdx } = path.pop()!;
        parent.keys.splice(childIdx, 0, promotedKey);
        parent.children.splice(childIdx + 1, 0, rightChild);

        const parentOverflow = parent.keys.length > input.maxKeys;
        snapshot(
          isLeafSplit ? `Copy ${promotedKey} to parent` : `Push ${promotedKey} to parent`,
          parentOverflow
            ? `Parent [${parent.keys.join('|')}] now exceeds ${input.maxKeys} keys and must split.`
            : `Inserted routing key ${promotedKey} into parent [${parent.keys.join('|')}].`,
          isLeafSplit ? 4 : 6,
          new Set([parent.id]),
          new Set([leftChild.id, rightChild.id]),
          parentOverflow ? parent.id : undefined,
        );
        isLeafSplit = false;

        if (!parentOverflow) break;

        const mid = Math.floor(parent.keys.length / 2);
        const upKey = parent.keys[mid];
        const rightKeys = parent.keys.splice(mid + 1);
        parent.keys.pop();
        const rightChildren = parent.children.splice(mid + 1);
        const rightInternal = makeNode(false, rightKeys, rightChildren);

        promotedKey = upKey;
        leftChild = parent;
        rightChild = rightInternal;

        if (path.length === 0) {
          root = makeNode(false, [promotedKey], [leftChild, rightChild]);
          snapshot(
            `Root split -> height ${getHeight(root)}`,
            `Internal root split around ${promotedKey}, creating a new top root [${promotedKey}].`,
            7,
            new Set([root.id]),
            new Set([leftChild.id, rightChild.id]),
          );
        }
      }
    }

    snapshot(
      'B+ tree balanced',
      `All ${input.keys.length} keys indexed with height ${getHeight(root)} across ${countLeaves(root)} leaf pages.`,
      1,
      new Set(),
      new Set([root.id]),
    );

    return {
      steps,
      output: {
        rootKeys: [...root.keys],
        height: getHeight(root),
        leafCount: countLeaves(root),
      },
    };
  },
};
