import type {
  AnimationStep,
  GraphEdgeState,
  GraphNodeState,
  ProblemDefinition,
} from '../../engine/types';

export interface GraphNodeInput {
  id: string;
  x: number;
  y: number;
}

export interface GraphEdgeInput {
  from: string;
  to: string;
  weight: number;
}

export interface DijkstraInput {
  nodes: GraphNodeInput[];
  edges: GraphEdgeInput[];
  start: string;
  goal: string;
}

export interface DijkstraOutput {
  distance: number;
  path: string[];
}

export const dijkstraShortestPath: ProblemDefinition<DijkstraInput, DijkstraOutput> = {
  slug: 'dijkstra-shortest-path',
  title: "Dijkstra's Shortest Path",
  hook: 'Always expand the closest unvisited town first so non-negative road costs lock in for good.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'graph',
  intuition:
    'Because every road has a non-negative cost, the closest unsettled node in the priority tray cannot be beaten by a detour through a farther node. Each pop settles one node permanently and relaxes its outgoing roads.',
  timeComplexity: 'O((V + E) log V)',
  spaceComplexity: 'O(V + E)',
  pseudocode: [
    'dist[start] = 0; push (0, start) into min-heap',
    'while min-heap is not empty:',
    '  (d, u) = pop smallest distance node',
    '  if u already settled: continue',
    '  mark u settled',
    '  for each road (u -> v, w):',
    '    if d + w < dist[v]: dist[v] = d + w; push (dist[v], v)',
  ],
  presets: [
    {
      id: 'detour-wins',
      label: 'Detour Beats Direct',
      input: {
        start: 'A',
        goal: 'F',
        nodes: [
          { id: 'A', x: 72, y: 145 },
          { id: 'B', x: 195, y: 65 },
          { id: 'C', x: 205, y: 220 },
          { id: 'D', x: 350, y: 70 },
          { id: 'E', x: 355, y: 220 },
          { id: 'F', x: 488, y: 145 },
        ],
        edges: [
          { from: 'A', to: 'B', weight: 2 },
          { from: 'A', to: 'C', weight: 6 },
          { from: 'B', to: 'C', weight: 3 },
          { from: 'B', to: 'D', weight: 7 },
          { from: 'C', to: 'E', weight: 2 },
          { from: 'D', to: 'F', weight: 2 },
          { from: 'E', to: 'D', weight: 1 },
          { from: 'E', to: 'F', weight: 5 },
        ],
      },
    },
    {
      id: 'coastal-loop',
      label: 'Shortcut Bridge',
      input: {
        start: 'S',
        goal: 'T',
        nodes: [
          { id: 'S', x: 75, y: 145 },
          { id: 'U', x: 220, y: 65 },
          { id: 'V', x: 220, y: 225 },
          { id: 'W', x: 365, y: 145 },
          { id: 'T', x: 490, y: 145 },
        ],
        edges: [
          { from: 'S', to: 'U', weight: 4 },
          { from: 'S', to: 'V', weight: 1 },
          { from: 'V', to: 'U', weight: 2 },
          { from: 'U', to: 'W', weight: 2 },
          { from: 'V', to: 'W', weight: 8 },
          { from: 'W', to: 'T', weight: 3 },
        ],
      },
    },
  ],
  generate(input) {
    const { nodes, edges, start, goal } = input;
    const dist = new Map<string, number>();
    const prev = new Map<string, string | null>();
    const settled = new Set<string>();
    const adj = new Map<string, { to: string; weight: number }[]>();

    for (const n of nodes) {
      dist.set(n.id, n.id === start ? 0 : Infinity);
      prev.set(n.id, null);
      adj.set(n.id, []);
    }
    for (const e of edges) {
      adj.get(e.from)?.push({ to: e.to, weight: e.weight });
    }

    const pq: { id: string; d: number }[] = [{ id: start, d: 0 }];
    const steps: AnimationStep[] = [];

    const edgeKey = (a: string, b: string) => `${a}->${b}`;

    const buildScene = (
      currentId?: string,
      checkingEdge?: string,
      relaxedEdge?: string,
      finalPath?: Set<string>,
      finalPathEdges?: Set<string>,
    ) => {
      const frontierIds = new Set(pq.filter((item) => !settled.has(item.id)).map((i) => i.id));
      const sortedPq = [...pq]
        .filter((item) => !settled.has(item.id))
        .sort((a, b) => a.d - b.d || a.id.localeCompare(b.id));

      return {
        kind: 'graph' as const,
        nodes: nodes.map((n) => {
          let state: GraphNodeState = 'unvisited';
          if (finalPath?.has(n.id)) state = 'path';
          else if (n.id === currentId) state = 'current';
          else if (settled.has(n.id)) state = 'settled';
          else if (frontierIds.has(n.id)) state = 'frontier';

          const d = dist.get(n.id) ?? Infinity;
          return {
            id: n.id,
            label: n.id,
            x: n.x,
            y: n.y,
            badge: d === Infinity ? '∞' : String(d),
            state,
          };
        }),
        edges: edges.map((e) => {
          const key = edgeKey(e.from, e.to);
          let state: GraphEdgeState = 'idle';
          if (finalPathEdges?.has(key)) state = 'path';
          else if (key === relaxedEdge) state = 'relaxed';
          else if (key === checkingEdge) state = 'checking';
          return {
            from: e.from,
            to: e.to,
            weight: e.weight,
            directed: true,
            state,
          };
        }),
        trayTitle: 'Min-Heap Tray',
        trayItems: sortedPq.slice(0, 6).map((item, idx) => ({
          label: `Node ${item.id}`,
          detail: `d = ${item.d}`,
          top: idx === 0,
        })),
        aux: [
          { label: 'Start', value: start },
          { label: 'Goal', value: goal },
          { label: 'Settled', value: `${settled.size}/${nodes.length}` },
        ],
      };
    };

    steps.push({
      title: `Seed start node ${start} at distance 0`,
      caption: `Every other node starts at ∞ until we discover a road reaching it. Drop (${start}, 0) into the min-heap tray.`,
      codeLine: 1,
      scene: buildScene(),
    });

    while (pq.length > 0) {
      pq.sort((a, b) => a.d - b.d || a.id.localeCompare(b.id));
      const popped = pq.shift()!;
      if (settled.has(popped.id)) continue;

      settled.add(popped.id);

      steps.push({
        title: `Settle ${popped.id} at cost ${popped.d}`,
        caption: `${popped.id} sits on top of the min-heap with distance ${popped.d}. No remaining path can reach ${popped.id} cheaper, so its distance is now permanent.`,
        codeLine: 5,
        scene: buildScene(popped.id),
      });

      if (popped.id === goal) {
        break;
      }

      for (const edge of adj.get(popped.id) ?? []) {
        const candidate = popped.d + edge.weight;
        const existing = dist.get(edge.to) ?? Infinity;
        const key = edgeKey(popped.id, edge.to);

        if (candidate < existing) {
          dist.set(edge.to, candidate);
          prev.set(edge.to, popped.id);
          pq.push({ id: edge.to, d: candidate });

          steps.push({
            title: `Relax ${popped.id} -> ${edge.to} (new best: ${candidate})`,
            caption: `Walking ${popped.id} -> ${edge.to} costs ${popped.d} + ${edge.weight} = ${candidate}, beating ${existing === Infinity ? '∞' : existing}. Update ${edge.to}'s badge and add it to the tray.`,
            codeLine: 7,
            scene: buildScene(popped.id, undefined, key),
          });
        } else {
          steps.push({
            title: `Keep ${edge.to} at ${existing}`,
            caption: `Road ${popped.id} -> ${edge.to} gives ${candidate}, which does not improve ${edge.to}'s current distance of ${existing}.`,
            codeLine: 6,
            scene: buildScene(popped.id, key),
          });
        }
      }
    }

    const path: string[] = [];
    let cursor: string | null = goal;
    while (cursor) {
      path.unshift(cursor);
      cursor = prev.get(cursor) ?? null;
    }

    const pathSet = new Set(path);
    const pathEdges = new Set<string>();
    for (let i = 0; i < path.length - 1; i++) {
      pathEdges.add(edgeKey(path[i], path[i + 1]));
    }
    const finalDistance = dist.get(goal) ?? Infinity;

    steps.push({
      title: `Shortest route: ${path.join(' -> ')} (cost ${finalDistance})`,
      caption: `Follow the parent pointers back from ${goal} to ${start}. Total road weight is ${finalDistance}.`,
      codeLine: 5,
      scene: {
        ...buildScene(undefined, undefined, undefined, pathSet, pathEdges),
        aux: [
          { label: 'Best Path', value: path.join(' -> '), tone: 'good' },
          { label: 'Total Cost', value: String(finalDistance), tone: 'highlight' },
        ],
      },
    });

    return {
      steps,
      output: {
        distance: finalDistance,
        path,
      },
    };
  },
};
