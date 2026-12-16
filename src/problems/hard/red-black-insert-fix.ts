import type {
  AnimationStep,
  AuxItem,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface RbInput {
  keys: number[];
}

export interface RbOutput {
  root: number | null;
  blackHeight: number;
  fixes: string[];
  levelColors: string[];
}

type RbColor = 'R' | 'B';

interface RbNode {
  key: number;
  color: RbColor;
  left: RbNode | null;
  right: RbNode | null;
  parent: RbNode | null;
}

function blackHeight(node: RbNode | null): number {
  let bh = 0;
  let cur = node;
  while (cur) {
    if (cur.color === 'B') bh += 1;
    cur = cur.left;
  }
  return bh;
}

function bfsColors(root: RbNode | null): string[] {
  if (!root) return [];
  const out: string[] = [];
  const q: RbNode[] = [root];
  while (q.length > 0) {
    const n = q.shift()!;
    out.push(`${n.key}:${n.color}`);
    if (n.left) q.push(n.left);
    if (n.right) q.push(n.right);
  }
  return out;
}

function layoutRb(root: RbNode | null, focusKeys: Set<number>): TreeNodeView[] {
  if (!root) return [];

  const inOrder: RbNode[] = [];
  let maxDepth = 0;
  const collect = (node: RbNode | null, depth: number) => {
    if (!node) return;
    if (depth > maxDepth) maxDepth = depth;
    collect(node.left, depth + 1);
    inOrder.push(node);
    collect(node.right, depth + 1);
  };
  collect(root, 0);

  const count = inOrder.length;
  const span = Math.min(440, Math.max(0, (count - 1) * 76));
  const startX = Math.round(280 - span / 2);
  const xByKey = new Map<number, number>();
  inOrder.forEach((n, idx) => {
    const x = count === 1 ? 280 : Math.round(startX + (span * idx) / (count - 1));
    xByKey.set(n.key, x);
  });

  const yStep = maxDepth > 0 ? Math.min(56, Math.floor(180 / maxDepth)) : 56;
  const views: TreeNodeView[] = [];
  const visit = (node: RbNode | null, parentId: string | undefined, depth: number) => {
    if (!node) return;
    const x = xByKey.get(node.key) ?? 280;
    const y = 48 + depth * yStep;
    const id = `rb-${node.key}`;
    let state: GraphNodeState = node.color === 'R' ? 'path' : 'settled';
    if (focusKeys.has(node.key)) state = 'current';
    views.push({
      id,
      label: String(node.key),
      x,
      y,
      parentId,
      badge: node.color === 'R' ? 'RED' : 'BLK',
      state,
    });
    visit(node.left, id, depth + 1);
    visit(node.right, id, depth + 1);
  };
  visit(root, undefined, 0);
  return views;
}

export const redBlackInsertFix: ProblemDefinition<RbInput, RbOutput> = {
  slug: 'red-black-insert-fix',
  title: 'Red-Black Tree Insert Fixup',
  hook: 'Insert every new key as a Red leaf, then fix double-Red collisions by recoloring a Red uncle or rotating past a Black uncle.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'tree',
  intuition:
    'A Red-Black tree keeps all root-to-null paths balanced by enforcing two simple rules: no two Red nodes touch, and every path counts the same number of Black nodes. Planting a new leaf as Red preserves black-height immediately. Whenever two Reds touch, either a Red uncle absorbs the extra Red upward (recolor), or a quick rotation swings the Black uncle side down to restore the rule.',
  timeComplexity: 'O(log n) per insert',
  spaceComplexity: 'O(n)',
  pseudocode: [
    'insert key as RED leaf z',
    'while z.parent is RED:',
    '  if uncle is RED: recolor parent & uncle BLACK, grand RED; z = grand',
    '  else if z is inner zig-zag child: rotate parent to straighten',
    '  else: recolor parent BLACK, grand RED; rotate grand',
    'root.color = BLACK',
  ],
  presets: [
    { id: 'uncle-recolor', label: 'Red Uncle & Rotation Mix', input: { keys: [10, 20, 30, 15, 17] } },
    { id: 'zigzag-double', label: 'LR & RL Zig-Zag Double Fix', input: { keys: [30, 10, 20, 40, 35] } },
    { id: 'ascending-cascade', label: 'Ascending Chain (1..7)', input: { keys: [1, 2, 3, 4, 5, 6, 7] } },
  ],
  generate(input) {
    let root: RbNode | null = null;
    const fixes: string[] = [];
    const steps: AnimationStep[] = [];

    const makeAux = (bh: number, tone: AuxItem['tone'] = 'default'): AuxItem[] => [
      { label: 'Black-Height', value: String(bh), tone },
      { label: 'Fixes', value: fixes.length ? fixes.join(', ') : 'none', tone: fixes.length ? 'highlight' : 'default' },
    ];

    const rotateLeft = (x: RbNode) => {
      const y = x.right!;
      x.right = y.left;
      if (y.left) y.left.parent = x;
      y.parent = x.parent;
      if (!x.parent) root = y;
      else if (x === x.parent.left) x.parent.left = y;
      else x.parent.right = y;
      y.left = x;
      x.parent = y;
    };

    const rotateRight = (y: RbNode) => {
      const x = y.left!;
      y.left = x.right;
      if (x.right) x.right.parent = y;
      x.parent = y.parent;
      if (!y.parent) root = x;
      else if (y === y.parent.left) y.parent.left = x;
      else y.parent.right = x;
      x.right = y;
      y.parent = x;
    };

    steps.push({
      title: 'Start Empty Red-Black Tree',
      caption: `Insert [${input.keys.join(', ')}] as Red leaves and repair any Red-Red violation after each step.`,
      codeLine: 1,
      scene: { kind: 'tree', nodes: [], aux: makeAux(0) },
    });

    for (const key of input.keys) {
      let cur = root;
      let parent: RbNode | null = null;
      while (cur) {
        parent = cur;
        cur = key < cur.key ? cur.left : cur.right;
      }
      let z: RbNode = { key, color: 'R', left: null, right: null, parent };
      if (!parent) root = z;
      else if (key < parent.key) parent.left = z;
      else parent.right = z;

      steps.push({
        title: `Insert ${key} as RED leaf`,
        caption: parent
          ? `Attach ${key} (RED) under ${parent.key} (${parent.color === 'R' ? 'RED' : 'BLK'}).`
          : `Plant ${key} as the initial root node.`,
        codeLine: 1,
        scene: {
          kind: 'tree',
          nodes: layoutRb(root, new Set([key])),
          aux: makeAux(blackHeight(root)),
        },
      });

      while (z.parent && z.parent.color === 'R') {
        const p = z.parent;
        const g = p.parent!;
        const pIsLeft = p === g.left;
        const uncle = pIsLeft ? g.right : g.left;

        if (uncle && uncle.color === 'R') {
          p.color = 'B';
          uncle.color = 'B';
          g.color = 'R';
          fixes.push(`Recolor@${g.key}`);
          steps.push({
            title: `Case 1: Red uncle ${uncle.key} — recolor at ${g.key}`,
            caption: `Both parent ${p.key} and uncle ${uncle.key} are RED, so paint them BLACK, lift RED to grandparent ${g.key}, and continue checking upward.`,
            codeLine: 3,
            scene: {
              kind: 'tree',
              nodes: layoutRb(root, new Set([g.key, p.key, uncle.key])),
              aux: makeAux(blackHeight(root)),
            },
          });
          z = g;
        } else {
          const isZigZag = pIsLeft ? z === p.right : z === p.left;
          if (isZigZag) {
            fixes.push(`${pIsLeft ? 'LR' : 'RL'}@${p.key}`);
            z = p;
            if (pIsLeft) rotateLeft(z);
            else rotateRight(z);
            steps.push({
              title: `Case 2: Straighten zig-zag at ${p.key}`,
              caption: `Uncle is BLACK and ${key} sits on an inner zig-zag branch. Rotate ${p.key} ${pIsLeft ? 'left' : 'right'} to line up a straight outer chain.`,
              codeLine: 4,
              scene: {
                kind: 'tree',
                nodes: layoutRb(root, new Set([z.key, z.parent!.key])),
                aux: makeAux(blackHeight(root)),
              },
            });
          }

          const p2 = z.parent!;
          const g2 = p2.parent!;
          p2.color = 'B';
          g2.color = 'R';
          const rotDir = p2 === g2.left ? 'R' : 'L';
          fixes.push(`Rot${rotDir}@${g2.key}`);
          if (rotDir === 'R') rotateRight(g2);
          else rotateLeft(g2);

          steps.push({
            title: `Case 3: Paint ${p2.key} BLACK & rotate ${rotDir === 'R' ? 'right' : 'left'} at ${g2.key}`,
            caption: `Recolor ${p2.key} BLACK, ${g2.key} RED, and rotate ${g2.key} ${rotDir === 'R' ? 'right' : 'left'} to balance the path without changing black-height.`,
            codeLine: 5,
            scene: {
              kind: 'tree',
              nodes: layoutRb(root, new Set([p2.key, g2.key])),
              aux: makeAux(blackHeight(root)),
            },
          });
        }
      }

      if (root && root.color === 'R') {
        root.color = 'B';
        steps.push({
          title: `Keep root ${root.key} BLACK`,
          caption: `The root rule requires ${root.key} to stay BLACK, increasing total black-height by 1 across every path.`,
          codeLine: 6,
          scene: {
            kind: 'tree',
            nodes: layoutRb(root, new Set([root.key])),
            aux: makeAux(blackHeight(root)),
          },
        });
      }
    }

    const bh = blackHeight(root);
    steps.push({
      title: 'Red-Black Tree Validated',
      caption: `All ${input.keys.length} keys obey no-double-Red and uniform black-height (${bh}) using ${fixes.length} fix(es).`,
      codeLine: 6,
      scene: {
        kind: 'tree',
        nodes: layoutRb(root, new Set()),
        aux: makeAux(bh, 'good'),
      },
    });

    return {
      steps,
      output: {
        root: root ? root.key : null,
        blackHeight: bh,
        fixes,
        levelColors: bfsColors(root),
      },
    };
  },
};
