import type {
  AnimationStep,
  GraphEdgeState,
  GraphNodeState,
  GraphScene,
  ProblemDefinition,
} from '../../engine/types';

export interface KosarajuNode {
  id: string;
  x: number;
  y: number;
}

export interface KosarajuInput {
  nodes: KosarajuNode[];
  edges: [string, string][];
}

export interface KosarajuOutput {
  sccs: string[][];
}

export const kosarajuTwoPassScc: ProblemDefinition<
  KosarajuInput,
  KosarajuOutput
> = {
  slug: 'kosaraju-two-pass-scc',
  title: "Kosaraju's Two-Pass SCC",
  hook: 'Run DFS once to stack nodes by finish time, flip every arrow backward, and peel off strongly connected components.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'graph',
  intuition:
    'The last node to finish DFS in Pass 1 belongs to a source component with no incoming bridge from outside. Flipping every edge reverses the condensation DAG so that source becomes a sink. Popping from the finish stack and walking the reversed graph traps each DFS cleanly inside one strongly connected component.',
  timeComplexity: 'O(V + E)',
  spaceComplexity: 'O(V + E)',
  pseudocode: [
    'Pass 1: DFS on G, push node to stack on exit',
    'Reverse all directed edges to form G^T',
    'while stack not empty:',
    '  u = stack.pop()',
    '  if u unvisited in Pass 2:',
    '    collect one SCC via DFS from u on G^T',
    'return sccs',
  ],
  presets: [
    {
      id: 'two-cycles-bridge',
      label: 'Two Cycles & Bridge',
      input: {
        nodes: [
          { id: 'A', x: 90, y: 85 }, { id: 'B', x: 210, y: 70 },
          { id: 'C', x: 210, y: 215 }, { id: 'D', x: 350, y: 85 },
          { id: 'E', x: 350, y: 215 }, { id: 'F', x: 475, y: 150 },
        ],
        edges: [
          ['A', 'B'], ['B', 'C'], ['C', 'A'],
          ['C', 'D'], ['D', 'E'], ['E', 'D'], ['E', 'F'],
        ],
      },
    },
    {
      id: 'diamond-cycle',
      label: 'Diamond With Cycle',
      input: {
        nodes: [
          { id: 'S', x: 85, y: 145 }, { id: 'U', x: 220, y: 70 },
          { id: 'V', x: 220, y: 220 }, { id: 'W', x: 355, y: 145 },
          { id: 'T', x: 475, y: 145 },
        ],
        edges: [
          ['S', 'U'], ['U', 'W'], ['W', 'V'], ['V', 'S'], ['W', 'T'],
        ],
      },
    },
    {
      id: 'three-islands',
      label: 'Three Components',
      input: {
        nodes: [
          { id: 'A', x: 95, y: 80 }, { id: 'B', x: 210, y: 80 },
          { id: 'C', x: 150, y: 210 }, { id: 'D', x: 345, y: 80 },
          { id: 'E', x: 465, y: 80 }, { id: 'F', x: 405, y: 210 },
        ],
        edges: [
          ['A', 'B'], ['B', 'A'], ['B', 'C'], ['C', 'D'],
          ['D', 'E'], ['E', 'F'], ['F', 'D'],
        ],
      },
    },
  ],
  generate(input) {
    const { nodes, edges } = input;
    const adj = new Map<string, string[]>();
    const revAdj = new Map<string, string[]>();
    for (const n of nodes) {
      adj.set(n.id, []);
      revAdj.set(n.id, []);
    }
    for (const [u, v] of edges) {
      adj.get(u)?.push(v);
      revAdj.get(v)?.push(u);
    }

    const vis1 = new Set<string>();
    const vis2 = new Set<string>();
    const finishOrder = new Map<string, number>();
    const stack: string[] = [];
    const sccOf = new Map<string, number>();
    const sccs: string[][] = [];
    const steps: AnimationStep[] = [];

    const buildScene = (opts: {
      reversed: boolean;
      current?: string;
      activeComp?: Set<string>;
      activeEdge?: [string, string];
      edgeMode?: GraphEdgeState;
      done?: boolean;
    }): GraphScene => {
      const { reversed, current, activeComp, activeEdge, edgeMode, done } = opts;
      return {
        kind: 'graph',
        nodes: nodes.map((n) => {
          const comp = sccOf.get(n.id);
          let state: GraphNodeState = 'unvisited';
          if (activeComp?.has(n.id)) state = 'path';
          else if (n.id === current) state = 'current';
          else if (reversed) {
            state = comp !== undefined ? 'settled' : 'frontier';
          } else {
            if (finishOrder.has(n.id)) state = 'settled';
            else if (vis1.has(n.id)) state = 'frontier';
          }
          const badge =
            comp !== undefined
              ? `C${comp + 1}`
              : finishOrder.has(n.id)
                ? `#${finishOrder.get(n.id)}`
                : undefined;
          return { id: n.id, label: n.id, x: n.x, y: n.y, badge, state };
        }),
        edges: edges.map(([u, v]) => {
          const from = reversed ? v : u;
          const to = reversed ? u : v;
          let state: GraphEdgeState = 'idle';
          if (activeEdge && activeEdge[0] === from && activeEdge[1] === to) {
            state = edgeMode ?? 'checking';
          } else if (done) {
            const c1 = sccOf.get(from);
            const c2 = sccOf.get(to);
            if (c1 !== undefined && c1 === c2) state = 'path';
          }
          return { from, to, directed: true, state };
        }),
        trayTitle: 'Finish Stack',
        trayItems: [...stack].reverse().map((id, idx) => ({
          label: `Node ${id}`,
          detail: `#${finishOrder.get(id)}`,
          top: idx === 0,
        })),
        aux: [
          { label: 'Phase', value: done ? 'Complete' : reversed ? 'Pass 2 (G^T)' : 'Pass 1 (G)' },
          { label: 'SCCs', value: String(sccs.length), tone: sccs.length > 0 ? 'good' : 'default' },
        ],
      };
    };

    steps.push({
      title: 'Start Pass 1: order nodes by DFS finish time',
      caption: 'Walk the original graph G and push each node onto the Finish Stack only after all its outgoing paths return.',
      codeLine: 1,
      scene: buildScene({ reversed: false }),
    });

    const dfs1 = (u: string) => {
      vis1.add(u);
      for (const v of adj.get(u) ?? []) {
        if (!vis1.has(v)) {
          steps.push({
            title: `Pass 1: walk ${u} -> ${v}`,
            caption: `Follow unvisited road ${u} -> ${v} deeper into G before ${u} can finish.`,
            codeLine: 1,
            scene: buildScene({ reversed: false, current: v, activeEdge: [u, v], edgeMode: 'checking' }),
          });
          dfs1(v);
        }
      }
      stack.push(u);
      finishOrder.set(u, stack.length);
      steps.push({
        title: `Pass 1: finish ${u} (#${stack.length})`,
        caption: `All paths out of ${u} are explored, so push ${u} onto the Finish Stack at position #${stack.length}.`,
        codeLine: 1,
        scene: buildScene({ reversed: false, current: u }),
      });
    };

    for (const n of nodes) {
      if (!vis1.has(n.id)) dfs1(n.id);
    }

    steps.push({
      title: 'Reverse every arrow to build G^T',
      caption: 'Flipping every edge traps the top node of the Finish Stack inside its own component so Pass 2 cannot leak downstream.',
      codeLine: 2,
      scene: buildScene({ reversed: true }),
    });

    const dfs2 = (u: string, compIdx: number, comp: string[]) => {
      vis2.add(u);
      sccOf.set(u, compIdx);
      comp.push(u);
      for (const v of revAdj.get(u) ?? []) {
        if (!vis2.has(v)) {
          steps.push({
            title: `Pass 2: collect ${v} via ${u} -> ${v} in G^T`,
            caption: `Since ${v} can reach ${u} in G and ${u} finished no earlier, ${v} shares component C${compIdx + 1}.`,
            codeLine: 6,
            scene: buildScene({
              reversed: true,
              current: v,
              activeComp: new Set(comp),
              activeEdge: [u, v],
              edgeMode: 'relaxed',
            }),
          });
          dfs2(v, compIdx, comp);
        }
      }
    };

    while (stack.length > 0) {
      const u = stack.pop()!;
      if (vis2.has(u)) {
        steps.push({
          title: `Pop ${u} — already assigned`,
          caption: `${u} already belongs to C${(sccOf.get(u) ?? 0) + 1}, so skip it and check the next node on the stack.`,
          codeLine: 4,
          scene: buildScene({ reversed: true }),
        });
        continue;
      }
      const compIdx = sccs.length;
      const comp: string[] = [];
      dfs2(u, compIdx, comp);
      sccs.push(comp);
      steps.push({
        title: `Lock SCC C${compIdx + 1}: {${comp.join(', ')}}`,
        caption: `DFS from ${u} on G^T stopped with nowhere else to reach. {${comp.join(', ')}} is a complete strongly connected component.`,
        codeLine: 6,
        scene: buildScene({ reversed: true, activeComp: new Set(comp) }),
      });
    }

    steps.push({
      title: `Found ${sccs.length} strongly connected component${sccs.length === 1 ? '' : 's'}`,
      caption: `Two linear passes peeled off all ${sccs.length} SCCs: ${sccs.map((c) => `{${c.join(',')}}`).join(', ')}.`,
      codeLine: 7,
      scene: buildScene({ reversed: false, done: true }),
    });

    return { steps, output: { sccs } };
  },
};
