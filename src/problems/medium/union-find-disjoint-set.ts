import type { AnimationStep, AuxItem, GraphNodeState, ProblemDefinition, TreeNodeView } from '../../engine/types';

export type DsuOp = { kind: 'union'; a: number; b: number } | { kind: 'find'; x: number };
export interface UnionFindInput { count: number; ops: DsuOp[]; }
export interface UnionFindOutput { parents: number[]; ranks: number[]; components: number; compressions: number; findPaths: number[][]; }

const u = (a: number, b: number): DsuOp => ({ kind: 'union', a, b });
const f = (x: number): DsuOp => ({ kind: 'find', x });

const PSEUDOCODE = [
  'parent = [0..n-1]; rank = [0..0]',
  'def find(x):',
  '  if parent[x] != x:',
  '    parent[x] = find(parent[x])  // compress',
  '  return parent[x]',
  'def union(a, b):',
  '  ra, rb = find(a), find(b)',
  '  attach lower rank under higher (tie: rank++)',
];

function layoutForest(parent: number[], rank: number[], states: Map<number, GraphNodeState>, badges: Map<number, string>): TreeNodeView[] {
  const n = parent.length;
  const children: number[][] = Array.from({ length: n }, () => []);
  const roots: number[] = [];
  for (let i = 0; i < n; i++) {
    if (parent[i] === i) roots.push(i);
    else children[parent[i]].push(i);
  }

  const widths = new Array<number>(n).fill(1);
  const measure = (node: number): number => {
    if (children[node].length === 0) return 1;
    widths[node] = children[node].reduce((sum, c) => sum + measure(c), 0);
    return widths[node];
  };
  for (const r of roots) measure(r);

  const totalSlots = Math.max(1, roots.reduce((sum, r) => sum + widths[r], 0));
  const views: TreeNodeView[] = [];
  const place = (node: number, minX: number, maxX: number, depth: number) => {
    const isRoot = parent[node] === node;
    views.push({
      id: String(node),
      label: String(node),
      x: Math.round((minX + maxX) / 2),
      y: 52 + depth * 60,
      parentId: isRoot ? undefined : String(parent[node]),
      badge: badges.get(node) ?? (isRoot ? `r=${rank[node]}` : undefined),
      state: states.get(node) ?? (isRoot ? 'settled' : 'unvisited'),
    });
    let cur = minX;
    const span = maxX - minX;
    for (const c of children[node]) {
      const share = (widths[c] / widths[node]) * span;
      place(c, cur, cur + share, depth + 1);
      cur += share;
    }
  };

  let curX = 42;
  for (const r of roots) {
    const share = (widths[r] / totalSlots) * 476;
    place(r, curX, curX + share, 0);
    curX += share;
  }
  return views;
}

export const unionFindDisjointSet: ProblemDefinition<UnionFindInput, UnionFindOutput> = {
  slug: 'union-find-disjoint-set',
  title: 'Union-Find & Path Compression',
  hook: 'Merge disjoint groups with union-by-rank and flatten tall parent chains during find so future lookups jump straight to the root.',
  course: 'graphs-trees',
  difficulty: 'medium',
  stageKind: 'tree',
  intuition:
    'Each set forms an upward-pointing tree whose root serves as its group representative. When merging two sets, union-by-rank hangs the shorter tree under the taller root so chains stay shallow. Then, whenever find climbs a multi-hop branch, path compression rewires every visited node straight beneath the root—turning tall ladders into flat two-level fans.',
  timeComplexity: 'O(alpha(n)) amortized',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'rank-and-compress',
      label: 'Rank-3 Tree & Deep Compress (8 nodes)',
      input: { count: 8, ops: [u(0, 1), u(2, 3), u(0, 2), u(4, 5), u(6, 7), u(4, 6), u(0, 4), f(7), f(3)] },
    },
    {
      id: 'rank-asymmetry-skip',
      label: 'Asymmetric Rank & Redundant Union (6 nodes)',
      input: { count: 6, ops: [u(0, 1), u(2, 3), u(0, 2), u(4, 3), u(1, 3), f(5)] },
    },
    {
      id: 'two-trees-bridge',
      label: 'Bridge Two Forests & Flatten (7 nodes)',
      input: { count: 7, ops: [u(0, 1), u(2, 3), u(0, 2), u(4, 5), u(4, 6), u(3, 6), f(5), f(6)] },
    },
  ],
  generate(input) {
    const parent = Array.from({ length: input.count }, (_, i) => i);
    const rank = new Array<number>(input.count).fill(0);
    const steps: AnimationStep[] = [];
    const findPaths: number[][] = [];
    let components = input.count;
    let compressions = 0;

    const pushStep = (title: string, caption: string, codeLine: number, states: Map<number, GraphNodeState>, badges: Map<number, string>, action: string, extraAux: AuxItem[] = []) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'tree',
          nodes: layoutForest(parent, rank, states, badges),
          aux: [
            { label: 'Components', value: String(components), tone: 'highlight' },
            { label: 'Compressions', value: String(compressions) },
            { label: 'Action', value: action },
            ...extraAux,
          ],
        },
      });
    };

    pushStep(`Initialize ${input.count} Singleton Sets`, `Start with ${input.count} isolated nodes, each pointing to itself with rank 0.`, 1, new Map(), new Map(), 'init');

    const resolveFind = (x: number, explicit: boolean): number => {
      const path = [x];
      let cur = x;
      while (parent[cur] !== cur) { cur = parent[cur]; path.push(cur); }
      const root = cur;
      if (explicit) findPaths.push([...path]);

      if (path.length >= 3) {
        const walkSt = new Map<number, GraphNodeState>([[root, 'settled'], [x, 'current']]);
        for (const mid of path.slice(1, -1)) walkSt.set(mid, 'frontier');
        pushStep(`Find(${x}) Climbs to Root ${root}`, `Follow parent pointers [${path.join(' -> ')}]. Because intermediate hops sit above ${x}, path compression can flatten this chain.`, 3, walkSt, new Map([[x, 'start'], [root, 'root']]), `find(${x})=${root}`);

        const toZip = path.slice(0, -2);
        for (const node of toZip) parent[node] = root;
        compressions += toZip.length;

        const zipSt = new Map<number, GraphNodeState>([[root, 'settled']]);
        const zipBg = new Map<number, string>([[root, `r=${rank[root]}`]]);
        for (const node of toZip) { zipSt.set(node, 'path'); zipBg.set(node, 'zip'); }
        pushStep(`Compress ${toZip.join(', ')} Directly to ${root}`, `Rewire ${toZip.join(', ')} straight under root ${root} so future finds finish in a single hop.`, 4, zipSt, zipBg, `zip -> ${root}`);
      } else if (explicit) {
        const st = new Map<number, GraphNodeState>([[root, 'settled'], [x, x === root ? 'path' : 'current']]);
        pushStep(`Find(${x}) -> Root ${root}`, path.length === 1 ? `${x} is already its own root, so no parent hops or compression are needed.` : `${x} already points straight to root ${root} (1 hop), so the branch is already flat.`, 5, st, new Map([[x, x === root ? `r=${rank[root]}` : 'flat']]), `find(${x})=${root}`);
      }
      return root;
    };

    for (const op of input.ops) {
      if (op.kind === 'find') { resolveFind(op.x, true); continue; }
      const ra = resolveFind(op.a, false);
      const rb = resolveFind(op.b, false);

      if (ra === rb) {
        pushStep(`Union(${op.a}, ${op.b}) Already Connected`, `Both ${op.a} and ${op.b} already share root ${ra}, so skip merging to avoid creating a cycle.`, 7, new Map([[ra, 'settled'], [op.a, 'frontier'], [op.b, 'frontier']]), new Map([[ra, 'same']]), `skip (${op.a},${op.b})`);
        continue;
      }

      let winner = ra;
      let loser = rb;
      let bumped = false;
      if (rank[ra] < rank[rb]) { winner = rb; loser = ra; }
      else if (rank[ra] === rank[rb]) { rank[ra] += 1; bumped = true; }
      parent[loser] = winner;
      components -= 1;

      const st = new Map<number, GraphNodeState>([[winner, 'settled'], [loser, 'path']]);
      if (op.a !== winner && op.a !== loser) st.set(op.a, 'frontier');
      if (op.b !== winner && op.b !== loser) st.set(op.b, 'frontier');
      const reason = bumped
        ? `Roots ${ra} and ${rb} tied at rank ${rank[winner] - 1}, so hang ${loser} under ${winner} and bump rank(${winner}) to ${rank[winner]}.`
        : `Root ${winner} (rank ${rank[winner]}) outranks root ${loser} (rank ${rank[loser]}), so hang ${loser} under ${winner}; rank stays ${rank[winner]}.`;
      pushStep(`Union(${op.a}, ${op.b}) -> Root ${winner}`, reason, 8, st, new Map([[winner, `r=${rank[winner]}`], [loser, 'link']]), `merge ${loser}->${winner}`);
    }

    const finalSt = new Map<number, GraphNodeState>();
    for (let i = 0; i < input.count; i++) finalSt.set(i, parent[i] === i ? 'path' : 'settled');
    pushStep(`Disjoint Sets Complete (${components} group${components === 1 ? '' : 's'})`, `Finished ${input.ops.length} operations with ${components} remaining component${components === 1 ? '' : 's'} and ${compressions} compressed link${compressions === 1 ? '' : 's'}.`, 8, finalSt, new Map(), 'done', [{ label: 'Status', value: 'Complete', tone: 'good' }]);

    return { steps, output: { parents: [...parent], ranks: [...rank], components, compressions, findPaths } };
  },
};
