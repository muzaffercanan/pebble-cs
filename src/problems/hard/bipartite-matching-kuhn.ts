import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphEdgeView,
  GraphNodeState,
  GraphNodeView,
  ProblemDefinition,
} from '../../engine/types';

export interface BipartiteMatchingInput {
  left: string[];
  right: string[];
  edges: [string, string][];
}

export interface BipartiteMatchingOutput {
  maxMatching: number;
  pairs: [string, string][];
  reassignments: number;
  unmatchedLeft: string[];
}

const PSEUDOCODE = [
  'matchR = {}  // right node -> matched left node',
  'for u in leftNodes:',
  '  seen = set()',
  '  if tryAugment(u, seen): total += 1',
  'def tryAugment(u, seen):',
  '  for v in adj[u]:',
  '    if v in seen: continue; seen.add(v)',
  '    if v not in matchR or tryAugment(matchR[v], seen):',
  '      matchR[v] = u; return true',
  '  return false',
  'return matchR',
];

const pairKey = (u: string, v: string) => `${u}->${v}`;

export const bipartiteMatchingKuhn: ProblemDefinition<BipartiteMatchingInput, BipartiteMatchingOutput> = {
  slug: 'bipartite-matching-kuhn',
  title: 'Bipartite Max Matching (Augmenting Paths)',
  hook: 'Find alternating paths that trade existing partners so a blocked left node can slip in and raise total matches by +1.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'graph',
  intuition:
    'A greedy matcher grabs the first free neighbor and gets stranded when a later vertex needs that exact partner. Kuhn DFS traces an alternating path: step along an unmatched edge to a taken right vertex, bounce back over its matched edge to the left side, and keep hunting for a free right vertex. Flipping every edge along that path trades k matched edges for k + 1 matched edges.',
  timeComplexity: 'O(V · E)',
  spaceComplexity: 'O(V)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'augmenting-chain',
      label: '3-Hop Augmenting Flip (3x3)',
      input: {
        left: ['L1', 'L2', 'L3'],
        right: ['R1', 'R2', 'R3'],
        edges: [
          ['L1', 'R1'], ['L1', 'R2'],
          ['L2', 'R2'], ['L2', 'R3'],
          ['L3', 'R1'],
        ],
      },
    },
    {
      id: 'hall-bottleneck',
      label: 'Hall Bottleneck (4x4, Max=3)',
      input: {
        left: ['A1', 'A2', 'A3', 'A4'],
        right: ['B1', 'B2', 'B3', 'B4'],
        edges: [
          ['A1', 'B1'], ['A1', 'B3'],
          ['A2', 'B1'], ['A2', 'B2'],
          ['A3', 'B1'], ['A3', 'B2'],
          ['A4', 'B1'], ['A4', 'B2'],
        ],
      },
    },
    {
      id: 'task-rebalance',
      label: '4-Task Server Cascade (4x4)',
      input: {
        left: ['T1', 'T2', 'T3', 'T4'],
        right: ['S1', 'S2', 'S3', 'S4'],
        edges: [
          ['T1', 'S1'], ['T1', 'S2'],
          ['T2', 'S2'], ['T2', 'S3'],
          ['T3', 'S3'], ['T3', 'S4'],
          ['T4', 'S1'], ['T4', 'S2'],
        ],
      },
    },
  ],
  generate(input) {
    const adj = new Map<string, string[]>();
    for (const u of input.left) adj.set(u, []);
    for (const [u, v] of input.edges) adj.get(u)?.push(v);

    const colY = (count: number, idx: number) =>
      count <= 3 ? 62 + idx * 83 : 52 + idx * 66;

    const matchR = new Map<string, string>();
    const matchL = new Map<string, string>();
    const failedLeft = new Set<string>();
    const steps: AnimationStep[] = [];
    let reassignments = 0;

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      currentNode: string | null,
      seenR: Set<string>,
      pathNodes: Set<string>,
      checkingEdge: [string, string] | null,
      relaxedEdges: Set<string>,
      actionLabel: string,
      extraAux: AuxItem[] = [],
    ) => {
      const nodes: GraphNodeView[] = [
        ...input.left.map((id, i) => {
          const partner = matchL.get(id);
          let state: GraphNodeState = 'unvisited';
          if (pathNodes.has(id)) state = 'path';
          else if (id === currentNode) state = 'current';
          else if (partner) state = 'settled';
          const badge = partner ? `=${partner}` : failedLeft.has(id) ? 'none' : undefined;
          return { id, label: id, x: 130, y: colY(input.left.length, i), badge, state };
        }),
        ...input.right.map((id, i) => {
          const partner = matchR.get(id);
          let state: GraphNodeState = 'unvisited';
          if (pathNodes.has(id)) state = 'path';
          else if (seenR.has(id)) state = 'frontier';
          else if (partner) state = 'settled';
          const badge = partner ? `=${partner}` : undefined;
          return { id, label: id, x: 430, y: colY(input.right.length, i), badge, state };
        }),
      ];

      const checkKey = checkingEdge ? pairKey(checkingEdge[0], checkingEdge[1]) : null;
      const edges: GraphEdgeView[] = input.edges.map(([u, v]) => {
        const key = pairKey(u, v);
        const isMatched = matchL.get(u) === v;
        let state: GraphEdgeState = 'idle';
        if (checkKey === key) state = 'checking';
        else if (relaxedEdges.has(key)) state = 'relaxed';
        else if (isMatched) state = 'path';
        return { from: u, to: v, directed: false, state };
      });

      const trayItems = input.left
        .filter((u) => matchL.has(u))
        .map((u) => ({ label: `${u} — ${matchL.get(u)}`, detail: 'matched', top: pathNodes.has(u) }));

      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'graph',
          nodes,
          edges,
          trayTitle: 'Matched Pairs',
          trayItems,
          aux: [
            { label: 'Matched', value: `${matchL.size} / ${input.left.length}`, tone: matchL.size > 0 ? 'good' : 'default' },
            { label: 'Action', value: actionLabel, tone: 'highlight' },
            ...extraAux,
          ],
        },
      });
    };

    pushStep(
      'Initialize empty bipartite matching',
      `Pair ${input.left.length} left vertices with ${input.right.length} right vertices. Green edges show current matches; dashed rings mark the active DFS vertex.`,
      1, null, new Set(), new Set(), null, new Set(), 'init',
    );

    for (const rootU of input.left) {
      const seen = new Set<string>();
      const trail: [string, string][] = [];
      const backEdges = new Set<string>();

      pushStep(
        `Search match for ${rootU}`,
        `Clear seen set and start an augmenting-path DFS from unmatched vertex ${rootU}.`,
        3, rootU, seen, new Set(), null, backEdges, `start ${rootU}`,
      );

      const tryAugment = (u: string): boolean => {
        for (const v of adj.get(u) ?? []) {
          if (seen.has(v)) {
            pushStep(
              `Skip visited ${v} from ${u}`,
              `${v} is already in seen for this search, so revisiting it cannot uncover a new free partner.`,
              7, u, seen, new Set(), [u, v], backEdges, `skip ${v}`,
            );
            continue;
          }
          seen.add(v);
          const owner = matchR.get(v);

          if (!owner) {
            trail.push([u, v]);
            const pathNodes = new Set<string>();
            for (const [lu, rv] of trail) { pathNodes.add(lu); pathNodes.add(rv); }
            pushStep(
              trail.length === 1 ? `${u} claims free ${v}` : `Free vertex ${v} completes path!`,
              trail.length === 1
                ? `${v} has no partner yet, so assign ${u} — ${v} directly.`
                : `Reached unmatched ${v}! Alternating path ${trail.map(([a, b]) => `${a}—${b}`).join(' = ')} trades ${trail.length - 1} old matches for ${trail.length} new ones.`,
              8, u, seen, trail.length > 1 ? pathNodes : new Set(), [u, v], backEdges, `found ${v}`,
            );

            for (const [lu, rv] of trail) {
              if (matchR.has(rv)) reassignments += 1;
              matchR.set(rv, lu);
              matchL.set(lu, rv);
            }
            pushStep(
              trail.length === 1 ? `Locked ${u} — ${v}` : `Flip augmenting path (+1 match)`,
              trail.length === 1
                ? `Added ${u} — ${v}, bringing total matching size to ${matchL.size}.`
                : `Swapped matched and unmatched edges along the path, raising matching size to ${matchL.size}.`,
              9, null, new Set(), pathNodes, null, new Set(), `match=${matchL.size}`,
            );
            return true;
          }

          trail.push([u, v]);
          backEdges.add(pairKey(owner, v));
          pushStep(
            `${u} probes ${v} (held by ${owner})`,
            `${v} is currently matched with ${owner}. Follow the matched edge back to ${owner} to see if ${owner} can shift elsewhere.`,
            8, owner, seen, new Set(), [u, v], backEdges, `${v} -> ${owner}`,
          );

          if (tryAugment(owner)) return true;

          trail.pop();
          backEdges.delete(pairKey(owner, v));
          pushStep(
            `Backtrack from ${owner} to ${u}`,
            `${owner} could not relocate to a free partner, so restore ${owner} — ${v} and try ${u}'s remaining edges.`,
            10, u, seen, new Set(), null, backEdges, `back to ${u}`,
          );
        }
        return false;
      };

      if (!tryAugment(rootU)) {
        failedLeft.add(rootU);
        pushStep(
          `No augmenting path for ${rootU}`,
          `All reachable right vertices from ${rootU} are crowded (Hall bottleneck), so ${rootU} stays unmatched.`,
          4, null, new Set(), new Set(), null, new Set(), `${rootU} blocked`,
        );
      }
    }

    const pairs: [string, string][] = input.left
      .filter((u) => matchL.has(u))
      .map((u) => [u, matchL.get(u)!]);
    const unmatchedLeft = input.left.filter((u) => !matchL.has(u));

    pushStep(
      `Maximum matching = ${pairs.length}`,
      `Finished all ${input.left.length} left vertices with ${pairs.length} matched pair${pairs.length === 1 ? '' : 's'} and ${reassignments} partner reassignment${reassignments === 1 ? '' : 's'}.`,
      11, null, new Set(), new Set(), null, new Set(), 'done',
      [{ label: 'Reassigns', value: String(reassignments) }],
    );

    return {
      steps,
      output: { maxMatching: pairs.length, pairs, reassignments, unmatchedLeft },
    };
  },
};
