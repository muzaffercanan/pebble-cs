import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphNodeState,
  ProblemDefinition,
} from '../../engine/types';

export interface BridgeNode {
  id: string;
  x: number;
  y: number;
}

export interface TarjanBridgesInput {
  nodes: BridgeNode[];
  edges: [string, string][];
}

export interface TarjanBridgesOutput {
  bridges: string[];
  lows: Record<string, number>;
}

const PSEUDOCODE = [
  'disc[u] = low[u] = timer++',
  'for each neighbor v of u (v != parent):',
  '  if v unvisited: dfs(v, u); low[u] = min(low[u], low[v])',
  '    if low[v] > disc[u]: mark (u, v) as a bridge',
  '  else if disc[v] < disc[u]: low[u] = min(low[u], disc[v])',
  'return all bridge edges',
];

const edgeKey = (a: string, b: string) => (a < b ? `${a}-${b}` : `${b}-${a}`);

export const tarjanBridgesGraph: ProblemDefinition<TarjanBridgesInput, TarjanBridgesOutput> = {
  slug: 'tarjan-bridges-graph',
  title: "Tarjan's Bridge Edges (DFS Low-Link)",
  hook: 'Spot every single-point-of-failure bridge edge in one DFS pass using discovery times and low-link detours.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'graph',
  intuition:
    'An edge (u, v) is a bridge only if removing it cuts v off from u. During a DFS walk, stamp each vertex with its discovery time and compute its low-link—the oldest ancestor reachable from its subtree via a back edge. When returning from child v to parent u, if low[v] stays strictly greater than disc[u], no detour from v climbs back up to u, proving (u, v) is the sole link.',
  timeComplexity: 'O(V + E)',
  spaceComplexity: 'O(V)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'two-triangles-bridge',
      label: 'Bowtie: Two Cycles & 1 Bridge (6 nodes)',
      input: {
        nodes: [
          { id: 'A', x: 75, y: 80 },
          { id: 'B', x: 75, y: 215 },
          { id: 'C', x: 205, y: 150 },
          { id: 'D', x: 355, y: 150 },
          { id: 'E', x: 485, y: 80 },
          { id: 'F', x: 485, y: 215 },
        ],
        edges: [
          ['A', 'B'],
          ['B', 'C'],
          ['C', 'A'],
          ['C', 'D'],
          ['D', 'E'],
          ['E', 'F'],
          ['F', 'D'],
        ],
      },
    },
    {
      id: 'spine-with-diamond',
      label: 'Diamond & Hanging Ends: 2 Bridges (6 nodes)',
      input: {
        nodes: [
          { id: '0', x: 65, y: 150 },
          { id: '1', x: 175, y: 150 },
          { id: '2', x: 285, y: 78 },
          { id: '3', x: 285, y: 222 },
          { id: '4', x: 395, y: 150 },
          { id: '5', x: 495, y: 150 },
        ],
        edges: [
          ['0', '1'],
          ['1', '2'],
          ['2', '3'],
          ['3', '1'],
          ['2', '4'],
          ['3', '4'],
          ['4', '5'],
        ],
      },
    },
    {
      id: 'ring-with-chord',
      label: '2-Edge-Connected Ring: 0 Bridges (5 nodes)',
      input: {
        nodes: [
          { id: 'P', x: 95, y: 150 },
          { id: 'Q', x: 225, y: 78 },
          { id: 'R', x: 405, y: 78 },
          { id: 'S', x: 465, y: 185 },
          { id: 'T', x: 255, y: 225 },
        ],
        edges: [
          ['P', 'Q'],
          ['Q', 'R'],
          ['R', 'S'],
          ['S', 'T'],
          ['T', 'P'],
          ['Q', 'T'],
        ],
      },
    },
  ],
  generate(input) {
    const adj = new Map<string, string[]>();
    for (const n of input.nodes) adj.set(n.id, []);
    for (const [u, v] of input.edges) {
      adj.get(u)?.push(v);
      adj.get(v)?.push(u);
    }

    const disc = new Map<string, number>();
    const low = new Map<string, number>();
    const stack: string[] = [];
    const onStack = new Set<string>();
    const finished = new Set<string>();
    const bridges: string[] = [];
    const bridgeKeys = new Set<string>();
    const steps: AnimationStep[] = [];
    let timer = 0;

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      currentNode: string | null,
      activeEdge: [string, string] | null,
      activeEdgeState: GraphEdgeState,
      highlightNodes: Set<string>,
    ) => {
      const nodes = input.nodes.map((n) => {
        const d = disc.get(n.id);
        const l = low.get(n.id);
        let state: GraphNodeState = 'unvisited';
        if (highlightNodes.has(n.id)) state = 'path';
        else if (n.id === currentNode) state = 'current';
        else if (onStack.has(n.id)) state = 'frontier';
        else if (finished.has(n.id)) state = 'settled';
        const badge = d !== undefined && l !== undefined ? `${d}/${l}` : undefined;
        return { id: n.id, label: n.id, x: n.x, y: n.y, badge, state };
      });
      const activeKey = activeEdge ? edgeKey(activeEdge[0], activeEdge[1]) : null;
      const edges = input.edges.map(([from, to]) => {
        const key = edgeKey(from, to);
        let state: GraphEdgeState = 'idle';
        if (bridgeKeys.has(key)) state = 'path';
        else if (activeKey === key) state = activeEdgeState;
        return { from, to, directed: false, state };
      });
      const trayItems = [...stack].reverse().map((id, idx) => ({
        label: id,
        detail: `d=${disc.get(id)} l=${low.get(id)}`,
        top: idx === 0,
      }));
      const aux: AuxItem[] = [
        { label: 'Timer', value: String(timer) },
        { label: 'Bridges', value: bridges.length > 0 ? bridges.join(', ') : 'none yet', tone: bridges.length > 0 ? 'good' : 'default' },
      ];
      steps.push({
        title,
        caption,
        codeLine,
        scene: { kind: 'graph', nodes, edges, trayTitle: 'DFS Call Stack', trayItems, aux },
      });
    };

    pushStep(
      'Initialize bridge DFS',
      'Every vertex starts unvisited with an empty DFS stack. Badges will show disc/low as the walk unfolds.',
      1, null, null, 'idle', new Set(),
    );

    const dfs = (u: string, parent: string | null) => {
      disc.set(u, timer);
      low.set(u, timer);
      timer += 1;
      stack.push(u);
      onStack.add(u);
      pushStep(
        `Visit ${u} (${disc.get(u)}/${low.get(u)})`,
        `Assign disc[${u}] = low[${u}] = ${disc.get(u)} and push ${u} onto the DFS stack.`,
        1, u, null, 'idle', new Set(),
      );

      for (const v of adj.get(u) ?? []) {
        if (v === parent) continue;
        if (!disc.has(v)) {
          pushStep(
            `Explore tree edge ${u} - ${v}`,
            `${v} is unvisited, so recurse down tree edge (${u}, ${v}) with ${u} as parent.`,
            3, u, [u, v], 'checking', new Set(),
          );
          dfs(v, u);
          const prevLow = low.get(u)!;
          const vLow = low.get(v)!;
          const uDisc = disc.get(u)!;
          if (vLow < prevLow) low.set(u, vLow);
          if (vLow > uDisc) {
            bridges.push(`${u}-${v}`);
            bridgeKeys.add(edgeKey(u, v));
            pushStep(
              `Bridge found: ${u} - ${v}!`,
              `low[${v}] = ${vLow} > disc[${u}] = ${uDisc}: no back edge from ${v}'s subtree reaches ${u} or higher, so (${u}, ${v}) is a bridge.`,
              4, u, [u, v], 'path', new Set([v]),
            );
          } else {
            pushStep(
              vLow < prevLow ? `Pull low[${u}] down to ${vLow}` : `Return ${v} -> ${u} (no bridge)`,
              vLow < prevLow
                ? `Child ${v} found a detour to depth ${vLow} <= disc[${u}] (${uDisc}), lowering low[${u}] from ${prevLow} to ${vLow}.`
                : `low[${v}] = ${vLow} <= disc[${u}] = ${uDisc}, so ${v}'s subtree already reaches ${u} or higher—(${u}, ${v}) is safe.`,
              3, u, [u, v], vLow < prevLow ? 'relaxed' : 'checking', new Set(),
            );
          }
        } else if (disc.get(v)! < disc.get(u)!) {
          const prevLow = low.get(u)!;
          const vDisc = disc.get(v)!;
          const nextLow = Math.min(prevLow, vDisc);
          low.set(u, nextLow);
          pushStep(
            `Back edge ${u} -> ${v} (disc=${vDisc})`,
            `${v} is an active ancestor at disc=${vDisc}. That bypass ${nextLow < prevLow ? `drops low[${u}] from ${prevLow} to ${nextLow}` : `keeps low[${u}] at ${nextLow}`}.`,
            5, u, [u, v], 'relaxed', new Set(),
          );
        }
      }

      stack.pop();
      onStack.delete(u);
      finished.add(u);
    };

    for (const n of input.nodes) {
      if (!disc.has(n.id)) dfs(n.id, null);
    }

    const endpointNodes = new Set<string>();
    for (const b of bridges) {
      const [u, v] = b.split('-');
      endpointNodes.add(u);
      endpointNodes.add(v);
    }
    pushStep(
      bridges.length > 0 ? `Found ${bridges.length} bridge${bridges.length > 1 ? 's' : ''}: ${bridges.join(', ')}` : 'Zero bridges — graph is 2-edge-connected',
      bridges.length > 0
        ? `DFS complete. Highlighted edge${bridges.length > 1 ? 's' : ''} (${bridges.join(', ')}) have low[child] > disc[parent] and split the graph if removed.`
        : 'Every subtree reached an ancestor via a back edge, so removing any single edge leaves the graph connected.',
      6, null, null, 'idle', endpointNodes,
    );

    const lows: Record<string, number> = {};
    for (const n of input.nodes) lows[n.id] = low.get(n.id)!;
    return { steps, output: { bridges, lows } };
  },
};
