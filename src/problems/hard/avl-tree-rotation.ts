import {
  AnimationStep,
  AuxItem,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface AvlInput {
  keys: number[];
}

export interface AvlOutput {
  root: number | null;
  rotations: string[];
  height: number;
}

interface AvlNode {
  key: number;
  left: AvlNode | null;
  right: AvlNode | null;
  height: number;
}

function heightOf(node: AvlNode | null): number {
  return node ? node.height : 0;
}

function updateHeight(node: AvlNode): void {
  node.height = 1 + Math.max(heightOf(node.left), heightOf(node.right));
}

function balanceFactor(node: AvlNode | null): number {
  return node ? heightOf(node.left) - heightOf(node.right) : 0;
}

function rotateRight(y: AvlNode): AvlNode {
  const x = y.left!;
  const t2 = x.right;
  x.right = y;
  y.left = t2;
  updateHeight(y);
  updateHeight(x);
  return x;
}

function rotateLeft(x: AvlNode): AvlNode {
  const y = x.right!;
  const t2 = y.left;
  y.left = x;
  x.right = t2;
  updateHeight(x);
  updateHeight(y);
  return y;
}

function layoutTree(
  root: AvlNode | null,
  highlight: Record<number, GraphNodeState>,
): TreeNodeView[] {
  const views: TreeNodeView[] = [];
  function visit(
    node: AvlNode | null,
    parentId: string | undefined,
    minX: number,
    maxX: number,
    depth: number,
  ): void {
    if (!node) return;
    const x = Math.round((minX + maxX) / 2);
    const y = Math.min(235, 55 + depth * 56);
    const bf = balanceFactor(node);
    const bfLabel = bf > 0 ? `+${bf}` : `${bf}`;
    const id = `n-${node.key}`;
    views.push({
      id,
      label: String(node.key),
      x,
      y,
      parentId,
      badge: `bf=${bfLabel}`,
      state: highlight[node.key] ?? 'settled',
    });
    visit(node.left, id, minX, x, depth + 1);
    visit(node.right, id, x, maxX, depth + 1);
  }
  visit(root, undefined, 55, 505, 0);
  return views;
}

function makeAux(rotations: string[], root: AvlNode | null): AuxItem[] {
  return [
    { label: 'Height', value: String(heightOf(root)) },
    {
      label: 'Rotations',
      value: rotations.length > 0 ? rotations.join(', ') : 'none',
      tone: rotations.length > 0 ? 'highlight' : 'default',
    },
  ];
}

export const avlTreeRotation: ProblemDefinition<AvlInput, AvlOutput> = {
  slug: 'avl-tree-rotation',
  title: 'AVL Tree Balance Rotation',
  hook: 'Keep a binary search tree shallow by rotating any subtree whose left and right heights drift apart by two.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'tree',
  intuition:
    'Think of each node as a tiny balance scale comparing the height of its left and right subtrees. Whenever a fresh insertion tips a scale to +2 or -2, a single or double pointer rotation lifts the middle key into the pivot spot. Because the in-order sequence never changes, search order stays intact while tree height stays logarithmic.',
  timeComplexity: 'O(log n) per insert',
  spaceComplexity: 'O(n)',
  pseudocode: [
    'insert key as a standard BST leaf',
    'walk back up, updating each node height',
    'bf = height(left) - height(right)',
    'if bf > 1: rotate right (left-right if zig-zag)',
    'if bf < -1: rotate left (right-left if zig-zag)',
    'return balanced root',
  ],
  presets: [
    { id: 'll-right', label: 'LL Right Rotation', input: { keys: [30, 20, 10] } },
    { id: 'lr-double', label: 'LR Double Rotation', input: { keys: [30, 10, 20] } },
    { id: 'mixed-chain', label: 'RR then RL Chain', input: { keys: [10, 20, 30, 25, 22] } },
  ],
  generate(input) {
    const steps: AnimationStep[] = [];
    const rotations: string[] = [];
    let root: AvlNode | null = null;

    steps.push({
      title: 'Start Empty AVL Tree',
      caption: `We will insert [${input.keys.join(', ')}] one key at a time, rebalancing whenever |bf| reaches 2.`,
      codeLine: 1,
      scene: { kind: 'tree', nodes: [], aux: makeAux(rotations, root) },
    });

    function insertAndRecord(node: AvlNode | null, key: number): AvlNode {
      if (!node) {
        return { key, left: null, right: null, height: 1 };
      }
      if (key < node.key) {
        node.left = insertAndRecord(node.left, key);
      } else {
        node.right = insertAndRecord(node.right, key);
      }
      updateHeight(node);
      return node;
    }

    function rebalance(node: AvlNode | null, insertedKey: number): AvlNode | null {
      if (!node) return null;
      if (insertedKey < node.key) {
        node.left = rebalance(node.left, insertedKey);
      } else if (insertedKey > node.key) {
        node.right = rebalance(node.right, insertedKey);
      }
      updateHeight(node);
      const bf = balanceFactor(node);

      if (bf > 1) {
        const leftChild = node.left!;
        const isZigZag = insertedKey > leftChild.key;
        const kind = isZigZag ? 'LR' : 'LL';
        steps.push({
          title: `Imbalance at ${node.key} (${kind})`,
          caption: `Node ${node.key} has bf=+${bf}. ${isZigZag ? `Zig-zag path via ${leftChild.key} needs a Left-Right rotation.` : `Straight left chain via ${leftChild.key} needs a Right rotation.`}`,
          codeLine: 4,
          scene: {
            kind: 'tree',
            nodes: layoutTree(root, { [node.key]: 'current', [leftChild.key]: 'frontier' }),
            aux: makeAux(rotations, root),
          },
        });
        if (isZigZag) {
          node.left = rotateLeft(leftChild);
        }
        const nextRoot = rotateRight(node);
        rotations.push(`${kind}@${node.key}`);
        return nextRoot;
      }

      if (bf < -1) {
        const rightChild = node.right!;
        const isZigZag = insertedKey < rightChild.key;
        const kind = isZigZag ? 'RL' : 'RR';
        steps.push({
          title: `Imbalance at ${node.key} (${kind})`,
          caption: `Node ${node.key} has bf=${bf}. ${isZigZag ? `Zig-zag path via ${rightChild.key} needs a Right-Left rotation.` : `Straight right chain via ${rightChild.key} needs a Left rotation.`}`,
          codeLine: 5,
          scene: {
            kind: 'tree',
            nodes: layoutTree(root, { [node.key]: 'current', [rightChild.key]: 'frontier' }),
            aux: makeAux(rotations, root),
          },
        });
        if (isZigZag) {
          node.right = rotateRight(rightChild);
        }
        const nextRoot = rotateLeft(node);
        rotations.push(`${kind}@${node.key}`);
        return nextRoot;
      }

      return node;
    }

    for (const key of input.keys) {
      const beforeRotCount = rotations.length;
      root = insertAndRecord(root, key);
      steps.push({
        title: `Insert ${key}`,
        caption: `Place ${key} as a BST leaf and refresh heights along the ancestor path.`,
        codeLine: 2,
        scene: {
          kind: 'tree',
          nodes: layoutTree(root, { [key]: 'current' }),
          aux: makeAux(rotations, root),
        },
      });

      root = rebalance(root, key);
      if (rotations.length > beforeRotCount) {
        const lastRot = rotations[rotations.length - 1];
        steps.push({
          title: `Balanced After ${lastRot}`,
          caption: `Rotation ${lastRot} restores every balance factor to -1, 0, or +1 while keeping BST order.`,
          codeLine: 6,
          scene: {
            kind: 'tree',
            nodes: layoutTree(root, root ? { [root.key]: 'path' } : {}),
            aux: makeAux(rotations, root),
          },
        });
      }
    }

    steps.push({
      title: 'AVL Tree Complete',
      caption: `All ${input.keys.length} keys sit in a balanced tree of height ${heightOf(root)} using ${rotations.length} rotation(s).`,
      codeLine: 6,
      scene: {
        kind: 'tree',
        nodes: layoutTree(root, root ? { [root.key]: 'path' } : {}),
        aux: [
          { label: 'Height', value: String(heightOf(root)), tone: 'good' },
          { label: 'Rotations', value: rotations.length > 0 ? rotations.join(', ') : 'none', tone: 'good' },
        ],
      },
    });

    return {
      steps,
      output: { root: root ? root.key : null, rotations, height: heightOf(root) },
    };
  },
};
