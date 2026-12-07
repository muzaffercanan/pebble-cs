import type {
  AnimationStep,
  AuxItem,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface BstNodeSpec {
  id: string;
  value: number;
  x: number;
  y: number;
  parentId?: string;
  leftId?: string;
  rightId?: string;
}

export interface BstSearchInput {
  nodes: BstNodeSpec[];
  rootId: string;
  target: number;
}

export interface BstSearchOutput {
  found: boolean;
  comparisons: number;
  visited: number[];
}

const BALANCED_NODES: BstNodeSpec[] = [
  { id: 'n20', value: 20, x: 280, y: 55, leftId: 'n10', rightId: 'n30' },
  { id: 'n10', value: 10, x: 160, y: 135, parentId: 'n20', leftId: 'n5', rightId: 'n15' },
  { id: 'n30', value: 30, x: 400, y: 135, parentId: 'n20', leftId: 'n25', rightId: 'n35' },
  { id: 'n5', value: 5, x: 95, y: 215, parentId: 'n10' },
  { id: 'n15', value: 15, x: 225, y: 215, parentId: 'n10' },
  { id: 'n25', value: 25, x: 335, y: 215, parentId: 'n30' },
  { id: 'n35', value: 35, x: 465, y: 215, parentId: 'n30' },
];

const SKEWED_NODES: BstNodeSpec[] = [
  { id: 's10', value: 10, x: 140, y: 55, rightId: 's20' },
  { id: 's20', value: 20, x: 235, y: 115, parentId: 's10', rightId: 's30' },
  { id: 's30', value: 30, x: 330, y: 175, parentId: 's20', rightId: 's40' },
  { id: 's40', value: 40, x: 425, y: 235, parentId: 's30' },
];

export const bstSearchWalk: ProblemDefinition<BstSearchInput, BstSearchOutput> = {
  slug: 'bst-search-walk',
  title: 'Binary Search Tree Lookup',
  hook: 'Compare against one node at a time to discard an entire half of the tree on every step.',
  course: 'graphs-trees',
  difficulty: 'easy',
  stageKind: 'tree',
  intuition:
    'Every node in a binary search tree acts like a signpost: everything smaller lives in its left branch and everything larger lives in its right branch. When your target is smaller than the current node, you can ignore the entire right subtree without ever looking inside it. In a balanced tree, each comparison cuts the remaining candidates roughly in half.',
  timeComplexity: 'O(h)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'node = root',
    'while node is not null:',
    '  if target == node.value:',
    '    return FOUND',
    '  if target < node.value:',
    '    node = node.left',
    '  else: node = node.right',
    'return NOT_FOUND',
  ],
  presets: [
    {
      id: 'balanced-hit',
      label: 'Balanced tree hit (target = 15)',
      input: { nodes: BALANCED_NODES, rootId: 'n20', target: 15 },
    },
    {
      id: 'balanced-miss',
      label: 'Balanced tree miss (target = 22)',
      input: { nodes: BALANCED_NODES, rootId: 'n20', target: 22 },
    },
    {
      id: 'skewed-chain',
      label: 'Skewed tree worst case (target = 40)',
      input: { nodes: SKEWED_NODES, rootId: 's10', target: 40 },
    },
  ],
  generate(input) {
    const { nodes, rootId, target } = input;
    const byId = new Map<string, BstNodeSpec>(nodes.map((n) => [n.id, n]));
    const states = new Map<string, GraphNodeState>(
      nodes.map((n) => [n.id, 'unvisited']),
    );
    const badges = new Map<string, string>();
    const visitedIds: string[] = [];
    const visitedValues: number[] = [];
    const steps: AnimationStep[] = [];

    const snapshot = (aux: AuxItem[]) => {
      const view: TreeNodeView[] = nodes.map((n) => ({
        id: n.id,
        label: String(n.value),
        x: n.x,
        y: n.y,
        parentId: n.parentId,
        badge: badges.get(n.id),
        state: states.get(n.id) ?? 'unvisited',
      }));
      return {
        kind: 'tree' as const,
        nodes: view,
        aux,
      };
    };

    steps.push({
      title: `Start lookup for ${target}`,
      caption: `Begin at the root node (${byId.get(rootId)?.value}) and walk down until we match ${target} or hit null.`,
      codeLine: 1,
      scene: snapshot([
        { label: 'Target', value: String(target), tone: 'highlight' },
        { label: 'Comparisons', value: '0' },
      ]),
    });

    let currId: string | undefined = rootId;
    let found = false;
    let comparisons = 0;

    while (currId) {
      const node = byId.get(currId);
      if (!node) break;
      comparisons += 1;
      visitedIds.push(node.id);
      visitedValues.push(node.value);
      states.set(node.id, 'current');

      if (target === node.value) {
        found = true;
        badges.set(node.id, 'hit!');
        for (const id of visitedIds) {
          states.set(id, 'path');
        }
        steps.push({
          title: `Found ${target}!`,
          caption: `Target ${target} equals node ${node.value}. Lookup succeeds after ${comparisons} comparison(s).`,
          codeLine: 4,
          scene: snapshot([
            { label: 'Target', value: String(target), tone: 'good' },
            { label: 'Result', value: 'FOUND', tone: 'good' },
            { label: 'Comparisons', value: String(comparisons) },
          ]),
        });
        break;
      }

      if (target < node.value) {
        badges.set(node.id, 'go L');
        steps.push({
          title: `${target} < ${node.value}: branch left`,
          caption: `Since ${target} is smaller than ${node.value}, discard the right subtree and step to the left child.`,
          codeLine: 6,
          scene: snapshot([
            { label: 'Target', value: String(target), tone: 'highlight' },
            { label: 'Current', value: String(node.value) },
            { label: 'Comparisons', value: String(comparisons) },
          ]),
        });
        states.set(node.id, 'settled');
        currId = node.leftId;
      } else {
        badges.set(node.id, 'go R');
        steps.push({
          title: `${target} > ${node.value}: branch right`,
          caption: `Since ${target} is greater than ${node.value}, discard the left subtree and step to the right child.`,
          codeLine: 7,
          scene: snapshot([
            { label: 'Target', value: String(target), tone: 'highlight' },
            { label: 'Current', value: String(node.value) },
            { label: 'Comparisons', value: String(comparisons) },
          ]),
        });
        states.set(node.id, 'settled');
        currId = node.rightId;
      }
    }

    if (!found) {
      steps.push({
        title: `Reached null — ${target} missing`,
        caption: `The next pointer is null, so ${target} is not in this BST after ${comparisons} comparison(s).`,
        codeLine: 8,
        scene: snapshot([
          { label: 'Target', value: String(target), tone: 'highlight' },
          { label: 'Result', value: 'NOT FOUND' },
          { label: 'Comparisons', value: String(comparisons) },
        ]),
      });
    }

    return {
      steps,
      output: { found, comparisons, visited: visitedValues },
    };
  },
};
