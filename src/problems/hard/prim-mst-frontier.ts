import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphNodeState,
  ProblemDefinition,
} from '../../engine/types';

interface PrimNode {
  id: string;
  label: string;
  x: number;
  y: number;
}

interface PrimEdge {
  from: string;
  to: string;
  weight: number;
}

interface PrimInput {
  nodes: PrimNode[];
  edges: PrimEdge[];
  startId: string;
}

interface PrimOutput {
  totalWeight: number;
  mstEdges: string[];
}

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

export const primMstFrontier: ProblemDefinition<PrimInput, PrimOutput> = {
  slug: 'prim-mst-frontier',
  title: "Prim's Minimum Spanning Tree",
  hook: 'Grow a single spanning tree outward by always picking the cheapest bridge crossing the frontier.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'graph',
  intuition:
    'Picture building a fiber network starting from one office. At every step, look at all cables that connect an already-wired office to an unwired one and lay the cheapest cable. Because any spanning tree must eventually cross that boundary, choosing the lightest crossing edge can never hurt the final total.',
  timeComplexity: 'O((V + E) log V)',
  spaceComplexity: 'O(V + E)',
  pseudocode: [
    'inMST = {start}; frontier = edges from start',
    'while |inMST| < |V|:',
    '  (u, v, w) = cheapest edge crossing into unvisited v',
    '  add v and edge (u, v) to MST',
    '  for each neighbor x of v not in MST:',
    '    if weight(v, x) < best[x]: best[x] = (v, weight)',
    'return MST edges and total weight',
  ],
  presets: [
    {
      id: 'campus-fiber',
      label: 'Campus Fiber (5 nodes)',
      input: {
        startId: 'A',
        nodes: [
          { id: 'A', label: 'A', x: 95, y: 145 },
          { id: 'B', label: 'B', x: 225, y: 75 },
          { id: 'C', label: 'C', x: 225, y: 215 },
          { id: 'D', label: 'D', x: 370, y: 75 },
          { id: 'E', label: 'E', x: 465, y: 155 },
        ],
        edges: [
          { from: 'A', to: 'B', weight: 4 },
          { from: 'A', to: 'C', weight: 2 },
          { from: 'B', to: 'C', weight: 1 },
          { from: 'B', to: 'D', weight: 5 },
          { from: 'C', to: 'D', weight: 8 },
          { from: 'C', to: 'E', weight: 7 },
          { from: 'D', to: 'E', weight: 3 },
        ],
      },
    },
    {
      id: 'heavy-shortcut-trap',
      label: 'Heavy Shortcut Trap',
      input: {
        startId: 'A',
        nodes: [
          { id: 'A', label: 'A', x: 95, y: 145 },
          { id: 'B', label: 'B', x: 230, y: 70 },
          { id: 'C', label: 'C', x: 230, y: 220 },
          { id: 'D', label: 'D', x: 380, y: 70 },
          { id: 'E', label: 'E', x: 465, y: 185 },
        ],
        edges: [
          { from: 'A', to: 'B', weight: 3 },
          { from: 'A', to: 'E', weight: 12 },
          { from: 'A', to: 'C', weight: 6 },
          { from: 'B', to: 'D', weight: 2 },
          { from: 'B', to: 'C', weight: 4 },
          { from: 'D', to: 'E', weight: 2 },
          { from: 'C', to: 'E', weight: 5 },
        ],
      },
    },
    {
      id: 'six-hub-ring',
      label: 'Six-Hub Ring',
      input: {
        startId: 'A',
        nodes: [
          { id: 'A', label: 'A', x: 90, y: 145 },
          { id: 'B', label: 'B', x: 205, y: 70 },
          { id: 'C', label: 'C', x: 205, y: 220 },
          { id: 'D', label: 'D', x: 345, y: 70 },
          { id: 'E', label: 'E', x: 345, y: 220 },
          { id: 'F', label: 'F', x: 470, y: 145 },
        ],
        edges: [
          { from: 'A', to: 'B', weight: 5 },
          { from: 'A', to: 'C', weight: 3 },
          { from: 'B', to: 'C', weight: 2 },
          { from: 'B', to: 'D', weight: 6 },
          { from: 'C', to: 'E', weight: 4 },
          { from: 'D', to: 'E', weight: 1 },
          { from: 'D', to: 'F', weight: 3 },
          { from: 'E', to: 'F', weight: 7 },
        ],
      },
    },
  ],
  generate(input) {
    const steps: AnimationStep[] = [];
    const inMst = new Set<string>([input.startId]);
    const mstEdgeKeys = new Set<string>();
    const mstEdges: string[] = [];
    const best = new Map<string, { from: string; weight: number }>();
    let totalWeight = 0;

    const adj = new Map<string, { to: string; weight: number }[]>();
    for (const n of input.nodes) adj.set(n.id, []);
    for (const e of input.edges) {
      adj.get(e.from)?.push({ to: e.to, weight: e.weight });
      adj.get(e.to)?.push({ to: e.from, weight: e.weight });
    }

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      opts?: { currentNode?: string; checkingKey?: string; relaxedKey?: string; done?: boolean },
    ) => {
      const frontierEntries = [...best.entries()]
        .filter(([id]) => !inMst.has(id))
        .sort((a, b) => a[1].weight - b[1].weight || a[0].localeCompare(b[0]));

      const nodes = input.nodes.map((n) => {
        let state: GraphNodeState = 'unvisited';
        if (opts?.done && inMst.has(n.id)) state = 'path';
        else if (opts?.currentNode === n.id) state = 'current';
        else if (inMst.has(n.id)) state = 'settled';
        else if (best.has(n.id)) state = 'frontier';

        const bestEntry = best.get(n.id);
        const badge = inMst.has(n.id)
          ? n.id === input.startId
            ? '0'
            : 'in'
          : bestEntry
            ? String(bestEntry.weight)
            : '∞';
        return { ...n, state, badge };
      });

      const edges = input.edges.map((e) => {
        const key = edgeKey(e.from, e.to);
        let state: GraphEdgeState = 'idle';
        if (mstEdgeKeys.has(key)) state = 'path';
        else if (opts?.checkingKey === key) state = 'checking';
        else if (opts?.relaxedKey === key) state = 'relaxed';
        return { from: e.from, to: e.to, weight: e.weight, state };
      });

      const aux: AuxItem[] = [
        { label: 'In MST', value: `${inMst.size}/${input.nodes.length}` },
        { label: 'Total Cost', value: String(totalWeight), tone: opts?.done ? 'good' : 'highlight' },
      ];

      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'graph',
          nodes,
          edges,
          trayTitle: 'Cut Frontier',
          trayItems: frontierEntries.map(([id, info], idx) => ({
            label: `${info.from}-${id}`,
            detail: `w=${info.weight}`,
            top: idx === 0,
          })),
          aux,
        },
      });
    };

    for (const nb of adj.get(input.startId) ?? []) {
      best.set(nb.to, { from: input.startId, weight: nb.weight });
    }
    pushStep(
      `Seed tree at ${input.startId}`,
      `Start the tree with ${input.startId} and record all outgoing edges as the initial cut frontier.`,
      1,
      { currentNode: input.startId },
    );

    while (inMst.size < input.nodes.length) {
      const candidates = [...best.entries()]
        .filter(([id]) => !inMst.has(id))
        .sort((a, b) => a[1].weight - b[1].weight || a[0].localeCompare(b[0]));
      if (candidates.length === 0) break;

      const [nextId, chosen] = candidates[0];
      const chosenKey = edgeKey(chosen.from, nextId);
      inMst.add(nextId);
      mstEdgeKeys.add(chosenKey);
      mstEdges.push(`${chosen.from}-${nextId}`);
      totalWeight += chosen.weight;

      pushStep(
        `Pick edge ${chosen.from}-${nextId} (${chosen.weight})`,
        `${chosen.from}-${nextId} is the lightest edge crossing the cut, so add ${nextId} to the tree (total ${totalWeight}).`,
        4,
        { currentNode: nextId, checkingKey: chosenKey },
      );

      for (const nb of adj.get(nextId) ?? []) {
        if (inMst.has(nb.to)) continue;
        const prev = best.get(nb.to);
        if (!prev || nb.weight < prev.weight) {
          best.set(nb.to, { from: nextId, weight: nb.weight });
          const note = prev
            ? `beats old cost ${prev.weight} via ${prev.from}`
            : `reaches ${nb.to} for the first time`;
          pushStep(
            `Update frontier for ${nb.to}`,
            `Edge ${nextId}-${nb.to} (weight ${nb.weight}) ${note}; update best cut edge for ${nb.to}.`,
            6,
            { currentNode: nextId, relaxedKey: edgeKey(nextId, nb.to) },
          );
        }
      }
    }

    pushStep(
      'Minimum spanning tree complete',
      `Connected all ${inMst.size} vertices using ${mstEdges.length} edges (${mstEdges.join(', ')}) for total weight ${totalWeight}.`,
      7,
      { done: true },
    );

    return { steps, output: { totalWeight, mstEdges } };
  },
};
