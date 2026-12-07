import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphNodeState,
  ProblemDefinition,
} from '../../engine/types';

export interface TarjanNode {
  id: string;
  x: number;
  y: number;
}

export interface TarjanInput {
  nodes: TarjanNode[];
  edges: [string, string][];
}

export interface TarjanOutput {
  sccs: string[][];
}

interface TarjanState {
  disc: Map<string, number>;
  low: Map<string, number>;
  stack: string[];
  onStack: Set<string>;
  sccOf: Map<string, number>;
  sccs: string[][];
  timer: number;
}

function buildScene(
  input: TarjanInput,
  st: TarjanState,
  currentNode: string | null,
  activeEdge: [string, string] | null,
  activeEdgeState: GraphEdgeState,
  justPopped: Set<string>,
  done: boolean,
) {
  const nodes = input.nodes.map((n) => {
    const d = st.disc.get(n.id);
    const l = st.low.get(n.id);
    const comp = st.sccOf.get(n.id);

    let state: GraphNodeState = 'unvisited';
    if (justPopped.has(n.id)) state = 'path';
    else if (comp !== undefined) state = 'settled';
    else if (n.id === currentNode) state = 'current';
    else if (st.onStack.has(n.id)) state = 'frontier';

    const badge =
      comp !== undefined
        ? `C${comp + 1}`
        : d !== undefined && l !== undefined
          ? `${d}/${l}`
          : undefined;

    return { id: n.id, label: n.id, x: n.x, y: n.y, badge, state };
  });

  const edges = input.edges.map(([from, to]) => {
    let state: GraphEdgeState = 'idle';
    if (activeEdge && activeEdge[0] === from && activeEdge[1] === to) {
      state = activeEdgeState;
    } else if (done) {
      const c1 = st.sccOf.get(from);
      const c2 = st.sccOf.get(to);
      if (c1 !== undefined && c1 === c2) state = 'path';
    }
    return { from, to, directed: true, state };
  });

  const trayItems = [...st.stack].reverse().map((id, idx) => ({
    label: id,
    detail: `d=${st.disc.get(id)} l=${st.low.get(id)}`,
    top: idx === 0,
  }));

  const lastScc = st.sccs.length > 0 ? st.sccs[st.sccs.length - 1] : null;
  const aux: AuxItem[] = [
    { label: 'Timer', value: `${st.timer}` },
    { label: 'SCCs', value: `${st.sccs.length}`, tone: st.sccs.length > 0 ? 'good' : 'default' },
    {
      label: 'Latest SCC',
      value: lastScc ? `{${lastScc.join(',')}}` : '—',
      tone: justPopped.size > 0 ? 'highlight' : 'default',
    },
  ];

  return {
    kind: 'graph' as const,
    nodes,
    edges,
    trayTitle: 'Tarjan Stack',
    trayItems,
    aux,
  };
}

export const tarjanScc: ProblemDefinition<TarjanInput, TarjanOutput> = {
  slug: 'tarjan-scc',
  title: "Tarjan's Strongly Connected Components",
  hook: 'Find every maximal cycle group in one DFS pass using discovery times, low-links, and a stack.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'graph',
  intuition:
    'Stamp each vertex with its DFS discovery time and track its low-link: the earliest discovery time reachable from its subtree via active stack edges. Whenever a vertex finishes DFS with low-link equal to its own discovery time, nothing in its subtree can escape higher up, so it is the root of a complete strongly connected component waiting on top of the stack.',
  timeComplexity: 'O(V + E)',
  spaceComplexity: 'O(V)',
  pseudocode: [
    'disc[u] = low[u] = timer++; push u onto stack',
    'for each edge u -> v:',
    '  if v unvisited: dfs(v); low[u] = min(low[u], low[v])',
    '  else if v on stack: low[u] = min(low[u], disc[v])',
    'if low[u] == disc[u]:',
    '  pop stack until u to form one SCC',
    '  mark popped vertices as settled',
  ],
  presets: [
    {
      id: 'two-cycles',
      label: 'Two Cycles & Tail (6 nodes)',
      input: {
        nodes: [
          { id: 'A', x: 95, y: 90 },
          { id: 'B', x: 215, y: 75 },
          { id: 'C', x: 215, y: 210 },
          { id: 'D', x: 345, y: 90 },
          { id: 'E', x: 345, y: 210 },
          { id: 'F', x: 470, y: 150 },
        ],
        edges: [
          ['A', 'B'],
          ['B', 'C'],
          ['C', 'A'],
          ['C', 'D'],
          ['D', 'E'],
          ['E', 'D'],
          ['E', 'F'],
        ],
      },
    },
    {
      id: 'single-giant-scc',
      label: 'Nested Back-Edge Cycle (5 nodes)',
      input: {
        nodes: [
          { id: '0', x: 95, y: 150 },
          { id: '1', x: 220, y: 75 },
          { id: '2', x: 220, y: 220 },
          { id: '3', x: 375, y: 220 },
          { id: '4', x: 375, y: 75 },
        ],
        edges: [
          ['0', '1'],
          ['1', '2'],
          ['2', '0'],
          ['2', '3'],
          ['3', '4'],
          ['4', '1'],
        ],
      },
    },
    {
      id: 'pure-dag',
      label: 'Acyclic DAG (5 trivial SCCs)',
      input: {
        nodes: [
          { id: 'A', x: 90, y: 150 },
          { id: 'B', x: 215, y: 80 },
          { id: 'C', x: 215, y: 220 },
          { id: 'D', x: 345, y: 150 },
          { id: 'E', x: 470, y: 150 },
        ],
        edges: [
          ['A', 'B'],
          ['A', 'C'],
          ['B', 'D'],
          ['C', 'D'],
          ['D', 'E'],
        ],
      },
    },
  ],
  generate(input) {
    const steps: AnimationStep[] = [];
    const adj = new Map<string, string[]>();
    for (const n of input.nodes) adj.set(n.id, []);
    for (const [u, v] of input.edges) adj.get(u)?.push(v);

    const st: TarjanState = {
      disc: new Map(),
      low: new Map(),
      stack: [],
      onStack: new Set(),
      sccOf: new Map(),
      sccs: [],
      timer: 0,
    };
    const empty = new Set<string>();

    steps.push({
      title: 'Initialize Tarjan DFS',
      caption: 'All vertices start unvisited with an empty Tarjan stack and timer = 0.',
      codeLine: 1,
      scene: buildScene(input, st, null, null, 'idle', empty, false),
    });

    const dfs = (u: string) => {
      st.disc.set(u, st.timer);
      st.low.set(u, st.timer);
      st.timer += 1;
      st.stack.push(u);
      st.onStack.add(u);

      steps.push({
        title: `Visit ${u}`,
        caption: `Assign disc[${u}] = low[${u}] = ${st.disc.get(u)} and push ${u} onto the Tarjan stack.`,
        codeLine: 1,
        scene: buildScene(input, st, u, null, 'idle', empty, false),
      });

      for (const v of adj.get(u) ?? []) {
        if (!st.disc.has(v)) {
          steps.push({
            title: `Explore Tree Edge ${u} -> ${v}`,
            caption: `${v} is unvisited, so recurse into ${v} from ${u}.`,
            codeLine: 3,
            scene: buildScene(input, st, u, [u, v], 'checking', empty, false),
          });
          dfs(v);
          const prevLow = st.low.get(u)!;
          const nextLow = Math.min(prevLow, st.low.get(v)!);
          st.low.set(u, nextLow);
          if (nextLow < prevLow) {
            steps.push({
              title: `Propagate Low-Link to ${u}`,
              caption: `Child ${v} reached earlier vertex ${nextLow}, lowering low[${u}] from ${prevLow} to ${nextLow}.`,
              codeLine: 3,
              scene: buildScene(input, st, u, [u, v], 'relaxed', empty, false),
            });
          }
        } else if (st.onStack.has(v)) {
          const prevLow = st.low.get(u)!;
          const nextLow = Math.min(prevLow, st.disc.get(v)!);
          st.low.set(u, nextLow);
          steps.push({
            title: `Back Edge ${u} -> ${v}`,
            caption: `${v} is on the active stack (disc=${st.disc.get(v)}), updating low[${u}] to ${nextLow}.`,
            codeLine: 4,
            scene: buildScene(input, st, u, [u, v], 'relaxed', empty, false),
          });
        } else {
          steps.push({
            title: `Ignore Cross Edge ${u} -> ${v}`,
            caption: `${v} already belongs to a settled SCC, so edge ${u} -> ${v} cannot update low[${u}].`,
            codeLine: 4,
            scene: buildScene(input, st, u, [u, v], 'checking', empty, false),
          });
        }
      }

      if (st.low.get(u) === st.disc.get(u)) {
        const comp: string[] = [];
        const compIdx = st.sccs.length;
        while (st.stack.length > 0) {
          const w = st.stack.pop()!;
          st.onStack.delete(w);
          st.sccOf.set(w, compIdx);
          comp.push(w);
          if (w === u) break;
        }
        st.sccs.push(comp);
        steps.push({
          title: `Pop SCC #${compIdx + 1}: {${comp.join(', ')}}`,
          caption: `low[${u}] == disc[${u}] == ${st.disc.get(u)}, so ${u} roots SCC #${compIdx + 1} popped from stack.`,
          codeLine: 6,
          scene: buildScene(input, st, u, null, 'idle', new Set(comp), false),
        });
      }
    };

    for (const n of input.nodes) {
      if (!st.disc.has(n.id)) dfs(n.id);
    }

    steps.push({
      title: `Found ${st.sccs.length} Strongly Connected Components`,
      caption: `Completed DFS in one pass. SCCs: ${st.sccs.map((c) => `{${c.join(',')}}`).join(' ')}.`,
      codeLine: 7,
      scene: buildScene(input, st, null, null, 'idle', empty, true),
    });

    return { steps, output: { sccs: st.sccs } };
  },
};
