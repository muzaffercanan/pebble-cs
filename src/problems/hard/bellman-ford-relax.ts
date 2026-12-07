import type {
  AnimationStep,
  GraphEdgeState,
  GraphNodeState,
  ProblemDefinition,
} from '../../engine/types';

export interface BFNodeInput {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface BFEdgeInput {
  from: string;
  to: string;
  weight: number;
}

export interface BellmanFordInput {
  source: string;
  nodes: BFNodeInput[];
  edges: BFEdgeInput[];
}

export interface BellmanFordOutput {
  distances: Record<string, number | null>;
  hasNegativeCycle: boolean;
}

export const bellmanFordRelax: ProblemDefinition<BellmanFordInput, BellmanFordOutput> = {
  slug: 'bellman-ford-relax',
  title: 'Bellman-Ford Negative Edges',
  hook: 'Find shortest paths even when edges carry negative weights, and catch negative-weight cycles.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'graph',
  intuition:
    'Unlike Dijkstra, Bellman-Ford never locks a node early because a negative edge downstream might offer a cheaper detour later. Instead, it relaxes every edge up to V - 1 times so shortest paths of up to V - 1 hops settle in order. If one more pass can still shrink any distance, the graph contains a negative cycle.',
  timeComplexity: 'O(V * E)',
  spaceComplexity: 'O(V)',
  pseudocode: [
    'dist[source] = 0; dist[others] = INF',
    'for pass = 1 to V - 1:',
    '  for each edge (u -> v, w):',
    '    if dist[u] + w < dist[v]:',
    '      dist[v] = dist[u] + w',
    'for each edge (u -> v, w):',
    '  if dist[u] + w < dist[v]: return NEGATIVE_CYCLE',
  ],
  presets: [
    {
      id: 'negative-shortcut',
      label: 'Negative Shortcut',
      input: {
        source: 'S',
        nodes: [
          { id: 'S', label: 'S', x: 95, y: 150 },
          { id: 'A', label: 'A', x: 265, y: 80 },
          { id: 'B', label: 'B', x: 265, y: 220 },
          { id: 'T', label: 'T', x: 455, y: 150 },
        ],
        edges: [
          { from: 'S', to: 'A', weight: 4 },
          { from: 'S', to: 'B', weight: 5 },
          { from: 'B', to: 'A', weight: -3 },
          { from: 'A', to: 'T', weight: 2 },
          { from: 'B', to: 'T', weight: 4 },
        ],
      },
    },
    {
      id: 'negative-cycle',
      label: 'Negative Cycle Trap',
      input: {
        source: 'S',
        nodes: [
          { id: 'S', label: 'S', x: 95, y: 150 },
          { id: 'A', label: 'A', x: 250, y: 150 },
          { id: 'B', label: 'B', x: 425, y: 85 },
          { id: 'C', label: 'C', x: 425, y: 215 },
        ],
        edges: [
          { from: 'S', to: 'A', weight: 2 },
          { from: 'A', to: 'B', weight: 3 },
          { from: 'B', to: 'C', weight: -2 },
          { from: 'C', to: 'A', weight: -3 },
        ],
      },
    },
  ],
  generate(input) {
    const steps: AnimationStep[] = [];
    const dist = new Map<string, number>();
    const parentEdge = new Map<string, string>();
    for (const n of input.nodes) {
      dist.set(n.id, n.id === input.source ? 0 : Infinity);
    }

    const fmt = (d: number) => (Number.isFinite(d) ? String(d) : '∞');
    const edgeKey = (e: BFEdgeInput) => `${e.from}->${e.to}`;

    const snapshot = (
      title: string,
      caption: string,
      codeLine: number,
      passLabel: string,
      activeEdge?: string,
      relaxedEdge?: string,
      cycleNodes?: Set<string>,
      settledAll?: boolean,
    ) => {
      const nodes = input.nodes.map((n) => {
        const d = dist.get(n.id) ?? Infinity;
        let state: GraphNodeState = Number.isFinite(d) ? 'frontier' : 'unvisited';
        if (settledAll && Number.isFinite(d)) state = 'settled';
        if (cycleNodes?.has(n.id)) state = 'current';
        else if (activeEdge && (activeEdge.startsWith(`${n.id}->`) || activeEdge.endsWith(`->${n.id}`))) {
          state = 'current';
        }
        return {
          id: n.id,
          label: n.label,
          x: n.x,
          y: n.y,
          badge: fmt(d),
          state,
        };
      });

      const treeEdges = new Set(parentEdge.values());
      const edges = input.edges.map((e) => {
        const key = edgeKey(e);
        let state: GraphEdgeState = 'idle';
        if (settledAll && treeEdges.has(key)) state = 'path';
        if (key === activeEdge) state = 'checking';
        if (key === relaxedEdge) state = 'relaxed';
        return {
          from: e.from,
          to: e.to,
          weight: e.weight,
          directed: true,
          state,
        };
      });

      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'graph',
          nodes,
          edges,
          aux: [
            { label: 'Pass', value: passLabel },
            {
              label: 'Distances',
              value: input.nodes.map((n) => `${n.id}:${fmt(dist.get(n.id) ?? Infinity)}`).join(' '),
              tone: settledAll ? 'good' : 'default',
            },
          ],
        },
      });
    };

    snapshot(
      'Initialize distances',
      `Set source ${input.source} to 0 and all other vertices to ∞.`,
      1,
      'init',
    );

    const V = input.nodes.length;
    for (let pass = 1; pass <= V - 1; pass++) {
      let changed = false;
      for (const e of input.edges) {
        const du = dist.get(e.from) ?? Infinity;
        const dv = dist.get(e.to) ?? Infinity;
        if (!Number.isFinite(du)) continue;
        const cand = du + e.weight;
        const key = edgeKey(e);
        if (cand < dv) {
          dist.set(e.to, cand);
          parentEdge.set(e.to, key);
          changed = true;
          snapshot(
            `Pass ${pass}: relax ${e.from} -> ${e.to}`,
            `dist[${e.from}] (${du}) + (${e.weight}) = ${cand} improves dist[${e.to}] from ${fmt(dv)} to ${cand}.`,
            5,
            `${pass} / ${V - 1}`,
            undefined,
            key,
          );
        } else {
          snapshot(
            `Pass ${pass}: check ${e.from} -> ${e.to}`,
            `dist[${e.from}] (${du}) + (${e.weight}) = ${cand} does not beat dist[${e.to}] (${fmt(dv)}).`,
            4,
            `${pass} / ${V - 1}`,
            key,
          );
        }
      }
      if (!changed) break;
    }

    let hasNegativeCycle = false;
    for (const e of input.edges) {
      const du = dist.get(e.from) ?? Infinity;
      const dv = dist.get(e.to) ?? Infinity;
      if (Number.isFinite(du) && du + e.weight < dv) {
        hasNegativeCycle = true;
        const cand = du + e.weight;
        dist.set(e.to, cand);
        snapshot(
          'Negative cycle detected',
          `On the extra pass, ${e.from} -> ${e.to} still drops dist[${e.to}] from ${dv} to ${cand}. Distances can shrink forever.`,
          7,
          `check (${V})`,
          undefined,
          edgeKey(e),
          new Set([e.from, e.to]),
        );
        break;
      }
    }

    if (!hasNegativeCycle) {
      snapshot(
        'Shortest paths settled',
        `Extra verification pass found no improvements. All shortest distances from ${input.source} are final.`,
        6,
        'done',
        undefined,
        undefined,
        undefined,
        true,
      );
    }

    const distances: Record<string, number | null> = {};
    for (const n of input.nodes) {
      const d = dist.get(n.id) ?? Infinity;
      distances[n.id] = Number.isFinite(d) ? d : null;
    }

    return { steps, output: { distances, hasNegativeCycle } };
  },
};
