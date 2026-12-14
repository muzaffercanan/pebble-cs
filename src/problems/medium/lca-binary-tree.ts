import type {
  AnimationStep,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface LcaNodeInput {
  id: string;
  label: string;
  leftId?: string;
  rightId?: string;
}

export interface LcaBinaryTreeInput {
  rootId: string;
  p: string;
  q: string;
  nodes: LcaNodeInput[];
}

export interface LcaBinaryTreeOutput {
  lca: string | null;
  visitedOrder: string[];
  calls: number;
}

const LEVEL_Y = [46, 108, 170, 232];
const LEVEL_DX = [130, 68, 34, 18];

const n = (id: string, leftId?: string, rightId?: string): LcaNodeInput => ({
  id,
  label: id,
  leftId,
  rightId,
});

export const lcaBinaryTree: ProblemDefinition<LcaBinaryTreeInput, LcaBinaryTreeOutput> = {
  slug: 'lca-binary-tree',
  title: 'Lowest Common Ancestor Walk',
  hook: 'Bubble target hits upward in post-order so the first node whose left and right branches both report a match is the LCA.',
  course: 'graphs-trees',
  difficulty: 'medium',
  stageKind: 'tree',
  intuition:
    'In a general binary tree without parent pointers, let each subtree report whether it contains p or q. If a node sees one target bubble up from its left branch and the other from its right branch, that fork is their lowest common ancestor. Stopping immediately when hitting p or q also handles the case where one target sits directly above the other.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(h)',
  pseudocode: [
    'function lca(node, p, q):',
    '  if node is null: return null',
    '  if node == p or node == q: return node',
    '  left = lca(node.left, p, q)',
    '  right = lca(node.right, p, q)',
    '  if left != null and right != null: return node',
    '  return left != null ? left : right',
  ],
  presets: [
    {
      id: 'split-subtrees',
      label: 'Fork at Subtree (6 & 4 → 5)',
      input: {
        rootId: '3',
        p: '6',
        q: '4',
        nodes: [
          n('3', '5', '1'), n('5', '6', '2'), n('1', '0', '8'),
          n('6'), n('2', '7', '4'), n('0'), n('8'), n('7'), n('4'),
        ],
      },
    },
    {
      id: 'direct-ancestor',
      label: 'Direct Ancestor (5 & 7 → 5)',
      input: {
        rootId: '10',
        p: '5',
        q: '7',
        nodes: [
          n('10', '5', '15'), n('5', '2', '8'), n('15', '12', '20'),
          n('2'), n('8', '7'), n('7'), n('12'), n('20'),
        ],
      },
    },
    {
      id: 'root-bridge',
      label: 'Split Across Root (2 & 14 → 8)',
      input: {
        rootId: '8',
        p: '2',
        q: '14',
        nodes: [
          n('8', '4', '12'), n('4', '2', '6'), n('12', '10', '14'),
          n('2'), n('6'), n('10'), n('14'),
        ],
      },
    },
  ],
  generate(input) {
    const byId = new Map(input.nodes.map((n) => [n.id, n]));
    const steps: AnimationStep[] = [];
    const visitedOrder: string[] = [];
    const callStack: string[] = [];
    const returned = new Map<string, string | null>();
    let calls = 0;
    let lcaId: string | null = null;

    const labelOf = (id: string | null) => (id ? (byId.get(id)?.label ?? id) : 'null');

    const snapshot = (currentId: string | null): TreeNodeView[] => {
      const stackSet = new Set(callStack);
      const views: TreeNodeView[] = [];

      const place = (id: string, x: number, depth: number, parentId?: string) => {
        const node = byId.get(id);
        if (!node) return;
        const ret = returned.get(id);
        let state: GraphNodeState = 'unvisited';
        if (id === lcaId) state = 'path';
        else if (id === currentId) state = 'current';
        else if (stackSet.has(id)) state = 'frontier';
        else if (returned.has(id)) state = ret ? 'frontier' : 'settled';

        let badge: string | undefined;
        if (id === lcaId) badge = 'LCA!';
        else if (returned.has(id)) badge = ret ? `↑ ${labelOf(ret)}` : 'null';
        else if (id === input.p) badge = 'p';
        else if (id === input.q) badge = 'q';

        views.push({ id: node.id, label: node.label, x, y: LEVEL_Y[depth] ?? 232, parentId, badge, state });
        const dx = LEVEL_DX[depth] ?? 18;
        if (node.leftId) place(node.leftId, x - dx, depth + 1, node.id);
        if (node.rightId) place(node.rightId, x + dx, depth + 1, node.id);
      };

      place(input.rootId, 280, 0);
      return views;
    };

    const record = (title: string, caption: string, codeLine: number, currentId: string | null) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'tree',
          nodes: snapshot(currentId),
          aux: [
            { label: 'Targets', value: `p=${labelOf(input.p)}, q=${labelOf(input.q)}` },
            { label: 'Stack', value: callStack.length ? callStack.map(labelOf).join(' → ') : 'empty', tone: callStack.length ? 'highlight' : 'default' },
            { label: 'LCA', value: lcaId ? labelOf(lcaId) : '?', tone: lcaId ? 'good' : 'default' },
          ],
        },
      });
    };

    record(
      `Search for LCA(${labelOf(input.p)}, ${labelOf(input.q)})`,
      `Start at root ${labelOf(input.rootId)}. Each subtree returns a hit if it finds p or q, or null otherwise.`,
      1,
      null,
    );

    let splitFound = false;
    const dfs = (id: string | undefined): string | null => {
      if (!id) return null;
      const node = byId.get(id);
      if (!node) return null;

      calls += 1;
      visitedOrder.push(node.label);
      callStack.push(id);

      if (id === input.p || id === input.q) {
        const tag = id === input.p ? 'p' : 'q';
        returned.set(id, id);
        record(
          `Hit target ${tag} = ${node.label}`,
          `Found ${node.label} (${tag}). Return ${node.label} upward immediately — if the other target sits below, ${node.label} is already their LCA.`,
          3,
          id,
        );
        callStack.pop();
        return id;
      }

      record(`Visit node ${node.label}`, `Neither p nor q matches ${node.label}, so inspect its left and right subtrees recursively.`, 4, id);

      const left = dfs(node.leftId);
      const right = dfs(node.rightId);

      if (left !== null && right !== null) {
        lcaId = id;
        splitFound = true;
        returned.set(id, id);
        record(
          `Both branches hit at ${node.label}!`,
          `Left returned ${labelOf(left)} and right returned ${labelOf(right)}, so ${node.label} is the lowest node bridging both targets.`,
          6,
          id,
        );
        callStack.pop();
        return id;
      }

      const forwarded = left ?? right;
      returned.set(id, forwarded);
      record(
        forwarded ? `Bubble ${labelOf(forwarded)} up from ${node.label}` : `Subtree ${node.label} returns null`,
        forwarded
          ? `Only one side of ${node.label} found a target (${labelOf(forwarded)}), so pass ${labelOf(forwarded)} upward to its parent.`
          : `Neither branch under ${node.label} holds p or q, so report null to the parent.`,
        7,
        id,
      );
      callStack.pop();
      return forwarded;
    };

    const answer = dfs(input.rootId);
    lcaId = lcaId ?? answer;

    record(
      `LCA is ${labelOf(lcaId)}`,
      `Post-order recursion finished in ${calls} visit${calls === 1 ? '' : 's'}. Lowest common ancestor of ${labelOf(input.p)} and ${labelOf(input.q)} is ${labelOf(lcaId)}.`,
      splitFound ? 6 : 7,
      null,
    );

    return { steps, output: { lca: answer ? labelOf(answer) : null, visitedOrder, calls } };
  },
};
