import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphEdgeView,
  GraphNodeState,
  GraphNodeView,
  ProblemDefinition,
} from '../../engine/types';

export interface BfsNodeSpec {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface BfsInput {
  nodes: BfsNodeSpec[];
  edges: [string, string][];
  start: string;
}

export interface BfsOutput {
  order: string[];
  distances: Record<string, number>;
}

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}--${b}` : `${b}--${a}`;
}

export const bfsLevelWave: ProblemDefinition<BfsInput, BfsOutput> = {
  slug: 'bfs-level-wave',
  title: 'Breadth-First Search Wave',
  hook: 'Explore an unweighted graph ring by ring using a FIFO queue so the first arrival is always shortest.',
  course: 'graphs-trees',
  difficulty: 'easy',
  stageKind: 'graph',
  intuition:
    'Drop a pebble into a pond and watch the ripple expand one ring at a time. A first-in, first-out queue enforces that same rule: every node at distance d finishes before any node at distance d + 1 is expanded. Because closer nodes always claim their neighbors first, the first time you visit a node you already hold its shortest hop count.',
  timeComplexity: 'O(V + E)',
  spaceComplexity: 'O(V)',
  pseudocode: [
    'dist[start] = 0; queue = [start]',
    'while queue is not empty:',
    '  u = queue.dequeue()',
    '  for each neighbor v of u:',
    '    if v is unvisited:',
    '      dist[v] = dist[u] + 1; queue.enqueue(v)',
    'return order, dist',
  ],
  presets: [
    {
      id: 'ripple-mesh',
      label: 'Connected 6-node mesh',
      input: {
        start: 'A',
        nodes: [
          { id: 'A', label: 'A', x: 90, y: 145 },
          { id: 'B', label: 'B', x: 220, y: 80 },
          { id: 'C', label: 'C', x: 220, y: 210 },
          { id: 'D', label: 'D', x: 360, y: 80 },
          { id: 'E', label: 'E', x: 360, y: 210 },
          { id: 'F', label: 'F', x: 480, y: 145 },
        ],
        edges: [
          ['A', 'B'],
          ['A', 'C'],
          ['B', 'C'],
          ['B', 'D'],
          ['C', 'E'],
          ['D', 'F'],
          ['E', 'F'],
        ],
      },
    },
    {
      id: 'disconnected-island',
      label: 'Graph with unreachable island',
      input: {
        start: 'S',
        nodes: [
          { id: 'S', label: 'S', x: 95, y: 145 },
          { id: 'U', label: 'U', x: 225, y: 80 },
          { id: 'V', label: 'V', x: 225, y: 210 },
          { id: 'W', label: 'W', x: 350, y: 145 },
          { id: 'X', label: 'X', x: 475, y: 95 },
          { id: 'Y', label: 'Y', x: 475, y: 205 },
        ],
        edges: [
          ['S', 'U'],
          ['S', 'V'],
          ['U', 'W'],
          ['V', 'W'],
          ['X', 'Y'],
        ],
      },
    },
  ],
  generate(input) {
    const { nodes, edges, start } = input;
    const adj = new Map<string, string[]>();
    for (const n of nodes) adj.set(n.id, []);
    for (const [u, v] of edges) {
      adj.get(u)?.push(v);
      adj.get(v)?.push(u);
    }

    const nodeStates = new Map<string, GraphNodeState>();
    const edgeStates = new Map<string, GraphEdgeState>();
    for (const n of nodes) nodeStates.set(n.id, 'unvisited');
    for (const [u, v] of edges) edgeStates.set(edgeKey(u, v), 'idle');

    const distances: Record<string, number> = { [start]: 0 };
    const queue: string[] = [start];
    const order: string[] = [];
    const steps: AnimationStep[] = [];

    nodeStates.set(start, 'frontier');

    const snapshot = (aux: AuxItem[]) => {
      const nodeViews: GraphNodeView[] = nodes.map((n) => ({
        id: n.id,
        label: n.label,
        x: n.x,
        y: n.y,
        badge: distances[n.id] !== undefined ? `d=${distances[n.id]}` : undefined,
        state: nodeStates.get(n.id) ?? 'unvisited',
      }));
      const edgeViews: GraphEdgeView[] = edges.map(([u, v]) => ({
        from: u,
        to: v,
        state: edgeStates.get(edgeKey(u, v)) ?? 'idle',
      }));
      return {
        kind: 'graph' as const,
        nodes: nodeViews,
        edges: edgeViews,
        trayTitle: 'Queue (FIFO)',
        trayItems: queue.map((id, idx) => ({
          label: id,
          detail: `d=${distances[id]}`,
          top: idx === 0,
        })),
        aux,
      };
    };

    steps.push({
      title: `Seed queue with ${start}`,
      caption: `Set dist[${start}] = 0 and enqueue ${start} as the wave origin.`,
      codeLine: 1,
      scene: snapshot([
        { label: 'Wave', value: '0', tone: 'highlight' },
        { label: 'Visited', value: `1 / ${nodes.length}` },
      ]),
    });

    while (queue.length > 0) {
      const u = queue.shift()!;
      order.push(u);
      nodeStates.set(u, 'current');

      steps.push({
        title: `Dequeue ${u} (d=${distances[u]})`,
        caption: `Pop ${u} from the front of the queue and prepare to inspect its neighbors.`,
        codeLine: 3,
        scene: snapshot([
          { label: 'Current', value: u, tone: 'highlight' },
          { label: 'Wave', value: String(distances[u]) },
          { label: 'Settled', value: `${order.length - 1}` },
        ]),
      });

      for (const v of adj.get(u) ?? []) {
        const key = edgeKey(u, v);
        const prevEdge = edgeStates.get(key) ?? 'idle';
        edgeStates.set(key, 'checking');

        if (distances[v] === undefined) {
          distances[v] = distances[u] + 1;
          nodeStates.set(v, 'frontier');
          queue.push(v);

          steps.push({
            title: `Discover ${v} at d=${distances[v]}`,
            caption: `Neighbor ${v} is unvisited, so set dist[${v}] = ${distances[v]} and push it to the back of the queue.`,
            codeLine: 6,
            scene: snapshot([
              { label: 'Current', value: u, tone: 'highlight' },
              { label: 'Discovered', value: `${v} (d=${distances[v]})`, tone: 'good' },
              { label: 'Queue Size', value: String(queue.length) },
            ]),
          });

          edgeStates.set(key, 'relaxed');
        } else {
          steps.push({
            title: `Skip visited ${v}`,
            caption: `Neighbor ${v} already has dist[${v}] = ${distances[v]}, so no shorter path is possible.`,
            codeLine: 5,
            scene: snapshot([
              { label: 'Current', value: u, tone: 'highlight' },
              { label: 'Skipped', value: `${v} (d=${distances[v]})` },
              { label: 'Queue Size', value: String(queue.length) },
            ]),
          });

          edgeStates.set(key, prevEdge);
        }
      }

      nodeStates.set(u, 'settled');
    }

    const unreached = nodes.length - order.length;
    steps.push({
      title: 'BFS wave complete',
      caption:
        unreached === 0
          ? `Queue is empty. Reached all ${order.length} nodes in order ${order.join(' -> ')}.`
          : `Queue is empty. Reached ${order.length} nodes (${order.join(' -> ')}); ${unreached} node(s) remain unreachable.`,
      codeLine: 7,
      scene: snapshot([
        { label: 'Order', value: order.join('→'), tone: 'good' },
        { label: 'Reached', value: `${order.length} / ${nodes.length}`, tone: 'good' },
      ]),
    });

    return {
      steps,
      output: { order, distances },
    };
  },
};
