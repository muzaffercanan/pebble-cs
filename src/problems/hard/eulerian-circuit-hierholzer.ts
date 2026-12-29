import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphNodeState,
  GraphScene,
  ProblemDefinition,
} from '../../engine/types';

export interface EulerNode {
  id: string;
  x: number;
  y: number;
}

export interface EulerInput {
  nodes: EulerNode[];
  edges: [string, string][];
  start: string;
}

export interface EulerOutput {
  hasCircuit: boolean;
  circuit: string[];
  imbalancedNodes: string[];
}

const PSEUDOCODE = [
  'check inDegree[v] == outDegree[v] for every vertex v',
  'stack = [start]; circuit = []',
  'while stack is not empty:',
  '  u = stack.top()',
  '  if unusedEdges[u] not empty: push next neighbor v onto stack',
  '  else: circuit.prepend(stack.pop())  // splice completed loop',
];

export const eulerianCircuitHierholzer: ProblemDefinition<EulerInput, EulerOutput> = {
  slug: 'eulerian-circuit-hierholzer',
  title: "Hierholzer's Eulerian Circuit",
  hook: 'Walk until a loop closes back on itself, then unwind to splice every leftover detour into one continuous tour.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'graph',
  intuition:
    'In a connected directed graph where every vertex has matching in-degree and out-degree, any greedy walk can only get stuck back at a vertex whose cycle just closed. Instead of restarting, Hierholzer keeps a stack of the current trail: popping stuck vertices builds the end of the tour, and the first popped node that still owns an unused edge branches out into a fresh sub-cycle that splices right into place.',
  timeComplexity: 'O(V + E)',
  spaceComplexity: 'O(V + E)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'bowtie-splice',
      label: 'Bowtie Subtour Splice (5 nodes)',
      input: {
        nodes: [
          { id: 'A', x: 85, y: 150 },
          { id: 'C', x: 160, y: 68 },
          { id: 'B', x: 245, y: 150 },
          { id: 'D', x: 395, y: 78 },
          { id: 'E', x: 395, y: 222 },
        ],
        edges: [
          ['A', 'B'], ['B', 'C'], ['C', 'A'],
          ['B', 'D'], ['D', 'E'], ['E', 'B'],
        ],
        start: 'A',
      },
    },
    {
      id: 'nested-two-detours',
      label: 'Double Detour & 2-Cycle (6 nodes)',
      input: {
        nodes: [
          { id: 'S', x: 80, y: 150 },
          { id: 'U', x: 215, y: 78 },
          { id: 'V', x: 215, y: 222 },
          { id: 'W', x: 360, y: 56 },
          { id: 'X', x: 360, y: 145 },
          { id: 'Y', x: 360, y: 232 },
        ],
        edges: [
          ['S', 'U'], ['U', 'V'], ['V', 'S'],
          ['U', 'W'], ['W', 'X'], ['X', 'U'],
          ['V', 'Y'], ['Y', 'V'],
        ],
        start: 'S',
      },
    },
    {
      id: 'degree-mismatch',
      label: 'Degree Imbalance (No Circuit)',
      input: {
        nodes: [
          { id: 'A', x: 100, y: 150 },
          { id: 'B', x: 235, y: 80 },
          { id: 'C', x: 235, y: 220 },
          { id: 'D', x: 405, y: 80 },
        ],
        edges: [
          ['A', 'B'], ['B', 'C'], ['C', 'A'], ['B', 'D'],
        ],
        start: 'A',
      },
    },
  ],
  generate(input) {
    const { nodes, edges, start } = input;
    const inDeg = new Map<string, number>();
    const outDeg = new Map<string, number>();
    const adj = new Map<string, { to: string; edgeIdx: number }[]>();
    for (const n of nodes) {
      inDeg.set(n.id, 0);
      outDeg.set(n.id, 0);
      adj.set(n.id, []);
    }
    edges.forEach(([u, v], idx) => {
      outDeg.set(u, (outDeg.get(u) ?? 0) + 1);
      inDeg.set(v, (inDeg.get(v) ?? 0) + 1);
      adj.get(u)?.push({ to: v, edgeIdx: idx });
    });

    const imbalanced = nodes.filter((n) => inDeg.get(n.id) !== outDeg.get(n.id)).map((n) => n.id);
    const edgeStatus: ('unused' | 'on-stack' | 'locked')[] = Array(edges.length).fill('unused');
    const edgeOrder = new Map<number, number>();
    const stack: { node: string; viaEdge: number | null }[] = [];
    const circuit: string[] = [];
    const steps: AnimationStep[] = [];

    const buildScene = (opts: {
      current?: string | null;
      activeEdgeIdx?: number | null;
      showDegrees?: boolean;
      done?: boolean;
      extraAux?: AuxItem[];
    }): GraphScene => {
      const { current = null, activeEdgeIdx = null, showDegrees = false, done = false, extraAux = [] } = opts;
      const onStackSet = new Set(stack.map((item) => item.node));
      const inCircuitSet = new Set(circuit);
      const badSet = new Set(imbalanced);

      return {
        kind: 'graph',
        nodes: nodes.map((n) => {
          let state: GraphNodeState = 'unvisited';
          if (done) {
            state = imbalanced.length > 0 ? (badSet.has(n.id) ? 'path' : 'settled') : 'path';
          } else if (n.id === current) {
            state = 'current';
          } else if (onStackSet.has(n.id)) {
            state = 'frontier';
          } else if (inCircuitSet.has(n.id)) {
            state = 'settled';
          }
          const rem = adj.get(n.id)?.length ?? 0;
          const badge = showDegrees
            ? `${inDeg.get(n.id)}/${outDeg.get(n.id)}`
            : `out:${rem}`;
          return { id: n.id, label: n.id, x: n.x, y: n.y, badge, state };
        }),
        edges: edges.map(([from, to], idx) => {
          let state: GraphEdgeState = 'idle';
          if (idx === activeEdgeIdx) state = 'checking';
          else if (edgeStatus[idx] === 'locked') state = 'path';
          else if (edgeStatus[idx] === 'on-stack') state = 'relaxed';
          return { from, to, directed: true, weight: edgeOrder.get(idx), state };
        }),
        trayTitle: 'Walk Stack',
        trayItems: [...stack].reverse().map((item, idx) => ({
          label: item.node,
          detail: `out:${adj.get(item.node)?.length ?? 0}`,
          top: idx === 0,
        })),
        aux: [
          {
            label: 'Circuit',
            value: circuit.length > 0 ? circuit.join('->') : 'empty',
            tone: circuit.length > 0 ? 'good' : 'default',
          },
          ...extraAux,
        ],
      };
    };

    steps.push({
      title: 'Check In-Degree == Out-Degree',
      caption: 'Badges show in/out degree at every vertex. An Eulerian circuit can only exist if every vertex balances incoming and outgoing arrows.',
      codeLine: 1,
      scene: buildScene({ showDegrees: true, extraAux: [{ label: 'Edges', value: String(edges.length) }] }),
    });

    if (imbalanced.length > 0) {
      const detail = imbalanced.map((id) => `${id}(${inDeg.get(id)}/${outDeg.get(id)})`).join(', ');
      steps.push({
        title: `Imbalance at ${imbalanced.join(', ')} — No Circuit`,
        caption: `Degree mismatch at ${detail} means any walk gets permanently stranded without returning to close all edges.`,
        codeLine: 1,
        scene: buildScene({
          showDegrees: true,
          done: true,
          extraAux: [{ label: 'Result', value: 'Impossible', tone: 'highlight' }],
        }),
      });
      return { steps, output: { hasCircuit: false, circuit: [], imbalancedNodes: imbalanced } };
    }

    stack.push({ node: start, viaEdge: null });
    steps.push({
      title: `Seed Walk Stack at ${start}`,
      caption: `Every vertex has in == out degree. Push ${start} onto the walk stack and explore unused outgoing edges.`,
      codeLine: 2,
      scene: buildScene({ current: start, extraAux: [{ label: 'Unused', value: String(edges.length) }] }),
    });

    let unusedLeft = edges.length;
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      const nextList = adj.get(top.node)!;
      if (nextList.length > 0) {
        const next = nextList.shift()!;
        edgeStatus[next.edgeIdx] = 'on-stack';
        unusedLeft -= 1;
        stack.push({ node: next.to, viaEdge: next.edgeIdx });
        steps.push({
          title: `Walk ${top.node} -> ${next.to}`,
          caption: `Consume outgoing edge ${top.node} -> ${next.to} and push ${next.to} onto the stack (${nextList.length} left at ${top.node}).`,
          codeLine: 5,
          scene: buildScene({
            current: next.to,
            activeEdgeIdx: next.edgeIdx,
            extraAux: [{ label: 'Unused', value: String(unusedLeft) }],
          }),
        });
      } else {
        const popped = stack.pop()!;
        circuit.unshift(popped.node);
        if (popped.viaEdge !== null) {
          edgeStatus[popped.viaEdge] = 'locked';
        }
        const nextTop = stack[stack.length - 1]?.node ?? null;
        const canSplice = nextTop !== null && (adj.get(nextTop)?.length ?? 0) > 0;
        steps.push({
          title: `Pop Stuck ${popped.node} -> Prepend to Circuit`,
          caption: canSplice
            ? `${popped.node} has 0 unused edges left, so prepend it to the circuit. Unwinding reveals unused detour edges waiting at ${nextTop}!`
            : `${popped.node} has 0 unused edges left, so lock it at the front of the circuit and keep unwinding.`,
          codeLine: 6,
          scene: buildScene({
            current: nextTop,
            extraAux: [{ label: 'Unused', value: String(unusedLeft) }],
          }),
        });
      }
    }

    const usedEdges = new Set<number>();
    for (let i = 0; i < circuit.length - 1; i++) {
      const u = circuit[i];
      const v = circuit[i + 1];
      const idx = edges.findIndex(([eu, ev], ei) => eu === u && ev === v && !usedEdges.has(ei));
      if (idx !== -1) {
        usedEdges.add(idx);
        edgeOrder.set(idx, i + 1);
      }
    }

    steps.push({
      title: `Eulerian Circuit Complete (${edges.length} Edges)`,
      caption: `Full tour ${circuit.join(' -> ')} uses every edge exactly once; edge badges 1..${edges.length} show the spliced traversal order.`,
      codeLine: 6,
      scene: buildScene({
        done: true,
        extraAux: [{ label: 'Length', value: `${edges.length} edges`, tone: 'good' }],
      }),
    });

    return {
      steps,
      output: { hasCircuit: true, circuit, imbalancedNodes: [] },
    };
  },
};
