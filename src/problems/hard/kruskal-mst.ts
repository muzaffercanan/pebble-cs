import type {
  AnimationStep,
  GraphEdgeState,
  GraphNodeState,
  ProblemDefinition,
} from '../../engine/types';

export interface KruskalNodeInput {
  id: string;
  x: number;
  y: number;
}

export interface KruskalEdgeInput {
  from: string;
  to: string;
  weight: number;
}

export interface KruskalInput {
  nodes: KruskalNodeInput[];
  edges: KruskalEdgeInput[];
}

export interface KruskalOutput {
  totalWeight: number;
  edges: string[];
}

export const kruskalMst: ProblemDefinition<KruskalInput, KruskalOutput> = {
  slug: 'kruskal-mst',
  title: "Kruskal's Minimum Spanning Tree",
  hook: 'Sort every bridge by cost and keep adding the cheapest one that does not close a loop.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'graph',
  intuition:
    'A minimum spanning tree connects all nodes with the least total weight and zero cycles. By inspecting edges from cheapest to costliest and using Union-Find to reject edges whose endpoints already share a component, every accepted edge safely merges two separate islands.',
  timeComplexity: 'O(E log E)',
  spaceComplexity: 'O(V + E)',
  pseudocode: [
    'sort edges by weight ascending',
    'init union-find parent[v] = v for each node',
    'for (u, v, w) in sortedEdges:',
    '  if find(u) != find(v):',
    '    union(u, v); add (u, v) to mst',
    '    if mst.length == nodes.length - 1: break',
    'return mst',
  ],
  presets: [
    {
      id: 'village-bridges',
      label: '6-Island Bridges',
      input: {
        nodes: [
          { id: 'A', x: 75, y: 145 },
          { id: 'B', x: 200, y: 65 },
          { id: 'C', x: 200, y: 225 },
          { id: 'D', x: 355, y: 65 },
          { id: 'E', x: 355, y: 225 },
          { id: 'F', x: 485, y: 145 },
        ],
        edges: [
          { from: 'A', to: 'B', weight: 4 },
          { from: 'A', to: 'C', weight: 2 },
          { from: 'B', to: 'C', weight: 1 },
          { from: 'B', to: 'D', weight: 5 },
          { from: 'C', to: 'E', weight: 8 },
          { from: 'D', to: 'E', weight: 3 },
          { from: 'D', to: 'F', weight: 6 },
          { from: 'E', to: 'F', weight: 7 },
        ],
      },
    },
    {
      id: 'diamond-ring',
      label: '5-Node Cycle Trap',
      input: {
        nodes: [
          { id: 'S', x: 75, y: 145 },
          { id: 'U', x: 220, y: 65 },
          { id: 'V', x: 220, y: 225 },
          { id: 'W', x: 365, y: 145 },
          { id: 'T', x: 490, y: 145 },
        ],
        edges: [
          { from: 'S', to: 'U', weight: 3 },
          { from: 'S', to: 'V', weight: 4 },
          { from: 'U', to: 'V', weight: 2 },
          { from: 'U', to: 'W', weight: 6 },
          { from: 'V', to: 'W', weight: 5 },
          { from: 'W', to: 'T', weight: 1 },
        ],
      },
    },
    {
      id: 'fiber-grid',
      label: '4-Corner Fiber',
      input: {
        nodes: [
          { id: 'N1', x: 110, y: 75 },
          { id: 'N2', x: 440, y: 75 },
          { id: 'Hub', x: 275, y: 148 },
          { id: 'N3', x: 110, y: 220 },
          { id: 'N4', x: 440, y: 220 },
        ],
        edges: [
          { from: 'N1', to: 'N2', weight: 9 },
          { from: 'N1', to: 'N3', weight: 4 },
          { from: 'N2', to: 'N4', weight: 7 },
          { from: 'N3', to: 'N4', weight: 5 },
          { from: 'N1', to: 'Hub', weight: 3 },
          { from: 'N2', to: 'Hub', weight: 2 },
          { from: 'N3', to: 'Hub', weight: 6 },
          { from: 'N4', to: 'Hub', weight: 8 },
        ],
      },
    },
  ],
  generate(input) {
    const { nodes, edges } = input;
    const sortedEdges = [...edges].sort(
      (a, b) => a.weight - b.weight || a.from.localeCompare(b.from) || a.to.localeCompare(b.to),
    );

    const parent = new Map<string, string>(nodes.map((n) => [n.id, n.id]));
    const find = (id: string): string => {
      let cur = id;
      while (parent.get(cur) !== cur) {
        cur = parent.get(cur)!;
      }
      return cur;
    };

    const edgeKey = (a: string, b: string) => `${a}-${b}`;
    const pickedEdges = new Set<string>();
    const pickedList: string[] = [];
    const connectedNodes = new Set<string>();
    let totalWeight = 0;
    const steps: AnimationStep[] = [];

    const buildScene = (
      queueFromIdx: number,
      checkingKey?: string,
      activeEnds?: [string, string],
      done?: boolean,
    ) => ({
      kind: 'graph' as const,
      nodes: nodes.map((n) => {
        let state: GraphNodeState = 'unvisited';
        if (done) state = 'path';
        else if (activeEnds?.includes(n.id)) state = 'current';
        else if (connectedNodes.has(n.id)) state = 'settled';
        return {
          id: n.id,
          label: n.id,
          x: n.x,
          y: n.y,
          badge: find(n.id),
          state,
        };
      }),
      edges: edges.map((e) => {
        const key = edgeKey(e.from, e.to);
        let state: GraphEdgeState = 'idle';
        if (pickedEdges.has(key)) state = 'path';
        else if (key === checkingKey) state = 'checking';
        return {
          from: e.from,
          to: e.to,
          weight: e.weight,
          directed: false,
          state,
        };
      }),
      trayTitle: 'Sorted Edge Queue',
      trayItems: sortedEdges.slice(queueFromIdx, queueFromIdx + 6).map((e, idx) => ({
        label: `${e.from}–${e.to}`,
        detail: `w = ${e.weight}`,
        top: idx === 0,
      })),
      aux: [
        { label: 'MST Edges', value: `${pickedList.length}/${Math.max(0, nodes.length - 1)}` },
        { label: 'Total Cost', value: String(totalWeight), tone: 'highlight' as const },
      ],
    });

    steps.push({
      title: 'Sort edges and isolate each node',
      caption: `Every node starts in its own component (shown by its badge). Queue all ${sortedEdges.length} edges from lightest to heaviest.`,
      codeLine: 2,
      scene: buildScene(0),
    });

    for (let idx = 0; idx < sortedEdges.length; idx++) {
      const edge = sortedEdges[idx];
      const key = edgeKey(edge.from, edge.to);
      const rootU = find(edge.from);
      const rootV = find(edge.to);
      const merges = rootU !== rootV;

      steps.push({
        title: `Inspect ${edge.from}–${edge.to} (weight ${edge.weight})`,
        caption: merges
          ? `${edge.from} is in component ${rootU} and ${edge.to} is in ${rootV}. Different islands, so this bridge safely connects them without forming a loop.`
          : `${edge.from} and ${edge.to} already share component ${rootU}. Adding ${edge.from}–${edge.to} would create a redundant cycle, so skip it.`,
        codeLine: 4,
        scene: buildScene(idx, key, [edge.from, edge.to]),
      });

      if (merges) {
        const [winner, loser] = rootU.localeCompare(rootV) <= 0 ? [rootU, rootV] : [rootV, rootU];
        parent.set(loser, winner);
        pickedEdges.add(key);
        pickedList.push(key);
        connectedNodes.add(edge.from);
        connectedNodes.add(edge.to);
        totalWeight += edge.weight;

        steps.push({
          title: `Add ${edge.from}–${edge.to} and merge ${loser} -> ${winner}`,
          caption: `Joined ${rootU} and ${rootV} under root ${winner}. Running MST cost is now ${totalWeight}.`,
          codeLine: 5,
          scene: buildScene(idx + 1),
        });

        if (pickedList.length === nodes.length - 1) {
          break;
        }
      }
    }

    steps.push({
      title: `Minimum spanning tree complete (cost ${totalWeight})`,
      caption: `Picked ${pickedList.length} bridges (${pickedList.join(', ')}) to span all ${nodes.length} nodes with minimum total weight ${totalWeight}.`,
      codeLine: 7,
      scene: {
        ...buildScene(sortedEdges.length, undefined, undefined, true),
        aux: [
          { label: 'MST Cost', value: String(totalWeight), tone: 'good' },
          { label: 'Bridges', value: pickedList.join(', '), tone: 'highlight' },
        ],
      },
    });

    return {
      steps,
      output: {
        totalWeight,
        edges: pickedList,
      },
    };
  },
};
