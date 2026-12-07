import {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphEdgeView,
  GraphNodeState,
  GraphNodeView,
  ProblemDefinition,
} from '../../engine/types';

export interface FlowNodeSpec {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface FlowEdgeSpec {
  from: string;
  to: string;
  cap: number;
}

export interface MaxFlowInput {
  nodes: FlowNodeSpec[];
  edges: FlowEdgeSpec[];
  source: string;
  sink: string;
}

export interface MaxFlowOutput {
  maxFlow: number;
  augmentations: number;
}

interface ResidualEdge {
  to: string;
  revIndex: number;
  cap: number;
  origIndex: number; // >= 0 for forward original edge, -1 for reverse edge
}

function buildSceneData(
  input: MaxFlowInput,
  flows: number[],
  nodeStates: Record<string, GraphNodeState>,
  edgeStates: Record<number, GraphEdgeState>,
): { nodes: GraphNodeView[]; edges: GraphEdgeView[] } {
  const nodes: GraphNodeView[] = input.nodes.map((n) => ({
    id: n.id,
    label: n.label,
    x: n.x,
    y: n.y,
    badge: n.id === input.source ? 'src' : n.id === input.sink ? 'sink' : undefined,
    state: nodeStates[n.id] ?? 'unvisited',
  }));
  const edges: GraphEdgeView[] = input.edges.map((e, idx) => ({
    from: e.from,
    to: e.to,
    weight: e.cap - flows[idx],
    directed: true,
    state: edgeStates[idx] ?? 'idle',
  }));
  return { nodes, edges };
}

export const maxFlowEdmondsKarp: ProblemDefinition<MaxFlowInput, MaxFlowOutput> = {
  slug: 'max-flow-edmonds-karp',
  title: 'Edmonds-Karp Max Flow',
  hook: 'Push maximum flow from source to sink by always augmenting along the shortest remaining path in the residual graph.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'graph',
  intuition:
    'Think of the network as water pipes with fixed capacities and a hidden undo pipe pointing backward whenever water flows forward. Edmonds-Karp runs BFS to pick the fewest-hop augmenting path, pushes the bottleneck amount through it, and opens reverse residual capacity so later paths can reroute earlier choices. When BFS can no longer reach the sink, the reachable boundary is a saturated min-cut proving flow is optimal.',
  timeComplexity: 'O(V * E^2)',
  spaceComplexity: 'O(V + E)',
  pseudocode: [
    'set flow(u, v) = 0 on every directed edge',
    'while BFS finds shortest s-to-t path in residual graph:',
    '  bottleneck = min residual capacity along path',
    '  augment forward edges and update reverse residual edges',
    '  totalFlow += bottleneck',
    'return totalFlow (reachable set forms min-cut)',
  ],
  presets: [
    {
      id: 'diamond-net',
      label: 'Diamond Network',
      input: {
        source: 'S',
        sink: 'T',
        nodes: [
          { id: 'S', label: 'S', x: 85, y: 145 },
          { id: 'A', label: 'A', x: 280, y: 75 },
          { id: 'B', label: 'B', x: 280, y: 215 },
          { id: 'T', label: 'T', x: 475, y: 145 },
        ],
        edges: [
          { from: 'S', to: 'A', cap: 10 },
          { from: 'S', to: 'B', cap: 10 },
          { from: 'A', to: 'B', cap: 2 },
          { from: 'A', to: 'T', cap: 4 },
          { from: 'B', to: 'T', cap: 10 },
        ],
      },
    },
    {
      id: 'reverse-reroute',
      label: 'Reverse Edge Reroute',
      input: {
        source: 'S',
        sink: 'T',
        nodes: [
          { id: 'S', label: 'S', x: 85, y: 145 },
          { id: 'A', label: 'A', x: 280, y: 75 },
          { id: 'B', label: 'B', x: 280, y: 215 },
          { id: 'T', label: 'T', x: 475, y: 145 },
        ],
        edges: [
          { from: 'S', to: 'A', cap: 10 },
          { from: 'S', to: 'B', cap: 5 },
          { from: 'A', to: 'B', cap: 10 },
          { from: 'A', to: 'T', cap: 5 },
          { from: 'B', to: 'T', cap: 10 },
        ],
      },
    },
    {
      id: 'middle-bridge',
      label: 'Middle Bottleneck',
      input: {
        source: 'S',
        sink: 'T',
        nodes: [
          { id: 'S', label: 'S', x: 75, y: 145 },
          { id: 'A', label: 'A', x: 205, y: 75 },
          { id: 'B', label: 'B', x: 205, y: 215 },
          { id: 'C', label: 'C', x: 350, y: 145 },
          { id: 'T', label: 'T', x: 485, y: 145 },
        ],
        edges: [
          { from: 'S', to: 'A', cap: 8 },
          { from: 'S', to: 'B', cap: 6 },
          { from: 'A', to: 'C', cap: 4 },
          { from: 'B', to: 'C', cap: 5 },
          { from: 'C', to: 'T', cap: 7 },
        ],
      },
    },
  ],
  generate(input) {
    const adj = new Map<string, ResidualEdge[]>();
    for (const n of input.nodes) adj.set(n.id, []);

    const flows = new Array<number>(input.edges.length).fill(0);
    input.edges.forEach((e, idx) => {
      const fwdList = adj.get(e.from)!;
      const revList = adj.get(e.to)!;
      fwdList.push({ to: e.to, revIndex: revList.length, cap: e.cap, origIndex: idx });
      revList.push({ to: e.from, revIndex: fwdList.length - 1, cap: 0, origIndex: -1 });
    });

    const steps: AnimationStep[] = [];
    let totalFlow = 0;
    let augmentations = 0;

    const initGraph = buildSceneData(input, flows, { [input.source]: 'current' }, {});
    steps.push({
      title: 'Initialize Zero Flow',
      caption: 'All pipes start empty. Edge numbers show remaining residual capacity from source S to sink T.',
      codeLine: 1,
      scene: {
        kind: 'graph',
        ...initGraph,
        trayTitle: 'Edge Flows',
        trayItems: input.edges.map((e, i) => ({ label: `${e.from}->${e.to}`, detail: `${flows[i]}/${e.cap}` })),
        aux: [{ label: 'Total Flow', value: '0' }],
      },
    });

    while (true) {
      const parentEdge = new Map<string, { from: string; edge: ResidualEdge }>();
      const visited = new Set<string>([input.source]);
      const queue: string[] = [input.source];

      while (queue.length > 0 && !visited.has(input.sink)) {
        const u = queue.shift()!;
        for (const edge of adj.get(u) ?? []) {
          if (edge.cap > 0 && !visited.has(edge.to)) {
            visited.add(edge.to);
            parentEdge.set(edge.to, { from: u, edge });
            queue.push(edge.to);
          }
        }
      }

      if (!visited.has(input.sink)) {
        const cutNodes: Record<string, GraphNodeState> = {};
        for (const n of input.nodes) {
          cutNodes[n.id] = visited.has(n.id) ? 'settled' : 'unvisited';
        }
        const finalGraph = buildSceneData(input, flows, cutNodes, {});
        steps.push({
          title: 'No Augmenting Path — Max Flow Reached',
          caption: `BFS can only reach {${Array.from(visited).join(', ')}}. Every edge crossing out of this min-cut is saturated, confirming max flow = ${totalFlow}.`,
          codeLine: 6,
          scene: {
            kind: 'graph',
            ...finalGraph,
            trayTitle: 'Final Flows',
            trayItems: input.edges.map((e, i) => ({
              label: `${e.from}->${e.to}`,
              detail: `${flows[i]}/${e.cap}`,
              top: flows[i] === e.cap,
            })),
            aux: [
              { label: 'Max Flow', value: String(totalFlow), tone: 'good' },
              { label: 'Augmentations', value: String(augmentations), tone: 'good' },
            ],
          },
        });
        break;
      }

      // Reconstruct path and bottleneck
      const pathEdges: { from: string; edge: ResidualEdge }[] = [];
      let bottleneck = Number.POSITIVE_INFINITY;
      let curr = input.sink;
      while (curr !== input.source) {
        const step = parentEdge.get(curr)!;
        pathEdges.unshift(step);
        bottleneck = Math.min(bottleneck, step.edge.cap);
        curr = step.from;
      }

      const pathNodes: Record<string, GraphNodeState> = {};
      const pathEdgeStates: Record<number, GraphEdgeState> = {};
      const pathLabels = [input.source];
      for (const pe of pathEdges) {
        pathNodes[pe.from] = 'path';
        pathNodes[pe.edge.to] = 'path';
        pathLabels.push(pe.edge.to);
        if (pe.edge.origIndex >= 0) {
          pathEdgeStates[pe.edge.origIndex] = 'path';
        } else {
          const rev = adj.get(pe.edge.to)![pe.edge.revIndex];
          if (rev.origIndex >= 0) pathEdgeStates[rev.origIndex] = 'checking';
        }
      }

      const foundGraph = buildSceneData(input, flows, pathNodes, pathEdgeStates);
      steps.push({
        title: `BFS Path #${augmentations + 1}: ${pathLabels.join(' -> ')}`,
        caption: `Shortest residual path has ${pathEdges.length} hop(s) with bottleneck capacity ${bottleneck}.`,
        codeLine: 3,
        scene: {
          kind: 'graph',
          ...foundGraph,
          trayTitle: 'Augmenting Path',
          trayItems: pathEdges.map((pe) => ({
            label: `${pe.from}->${pe.edge.to}`,
            detail: `res ${pe.edge.cap}`,
            top: pe.edge.cap === bottleneck,
          })),
          aux: [
            { label: 'Bottleneck', value: `+${bottleneck}`, tone: 'highlight' },
            { label: 'Total Flow', value: String(totalFlow) },
          ],
        },
      });

      // Augment flow
      for (const pe of pathEdges) {
        pe.edge.cap -= bottleneck;
        const rev = adj.get(pe.edge.to)![pe.edge.revIndex];
        rev.cap += bottleneck;
        if (pe.edge.origIndex >= 0) {
          flows[pe.edge.origIndex] += bottleneck;
        } else if (rev.origIndex >= 0) {
          flows[rev.origIndex] -= bottleneck;
        }
      }
      totalFlow += bottleneck;
      augmentations += 1;

      const updatedGraph = buildSceneData(input, flows, pathNodes, pathEdgeStates);
      const aux: AuxItem[] = [
        { label: 'Pushed', value: `+${bottleneck}`, tone: 'good' },
        { label: 'Total Flow', value: String(totalFlow), tone: 'highlight' },
      ];
      steps.push({
        title: `Augment Flow to ${totalFlow}`,
        caption: `Pushed ${bottleneck} unit(s) along ${pathLabels.join(' -> ')} and updated residual capacities.`,
        codeLine: 5,
        scene: {
          kind: 'graph',
          ...updatedGraph,
          trayTitle: 'Edge Flows',
          trayItems: input.edges.map((e, i) => ({
            label: `${e.from}->${e.to}`,
            detail: `${flows[i]}/${e.cap}`,
            top: flows[i] === e.cap,
          })),
          aux,
        },
      });
    }

    return {
      steps,
      output: { maxFlow: totalFlow, augmentations },
    };
  },
};
