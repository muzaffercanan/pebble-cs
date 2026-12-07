import type {
  AnimationStep,
  GraphEdgeState,
  GraphNodeState,
  ProblemDefinition,
} from '../../engine/types';

export interface TopoNodeInput {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface TopoInput {
  nodes: TopoNodeInput[];
  edges: { from: string; to: string }[];
}

export interface TopoOutput {
  order: string[];
  hasCycle: boolean;
}

export const topologicalSortKahn: ProblemDefinition<TopoInput, TopoOutput> = {
  slug: 'topological-sort-kahn',
  title: "Course Prerequisites (Kahn's Topo Sort)",
  hook: 'Schedule courses with prerequisites by always taking the classes that have zero unmet requirements.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'graph',
  intuition:
    'Count how many prerequisites point into each course (its in-degree). Any course with in-degree 0 can be taken right now, so drop it into a ready queue. Each time you finish a course, erase its outgoing arrows; if any courses remain with arrows still pointing in when the queue empties, they are locked in a cycle.',
  timeComplexity: 'O(V + E)',
  spaceComplexity: 'O(V + E)',
  pseudocode: [
    'compute inDegree[v] for every vertex v',
    'queue = all vertices with inDegree[v] == 0',
    'while queue is not empty:',
    '  u = queue.popFront(); order.push(u)',
    '  for each neighbor v of u:',
    '    inDegree[v] -= 1',
    '    if inDegree[v] == 0: queue.push(v)',
    'hasCycle = order.length < V',
  ],
  presets: [
    {
      id: 'cs-track',
      label: 'CS Degree Track',
      input: {
        nodes: [
          { id: 'CS1', label: 'CS1', x: 95, y: 95 },
          { id: 'MTH', label: 'MTH', x: 95, y: 205 },
          { id: 'DS', label: 'DS', x: 240, y: 95 },
          { id: 'ALG', label: 'ALG', x: 240, y: 205 },
          { id: 'OS', label: 'OS', x: 375, y: 95 },
          { id: 'AI', label: 'AI', x: 470, y: 155 },
        ],
        edges: [
          { from: 'CS1', to: 'DS' },
          { from: 'MTH', to: 'DS' },
          { from: 'MTH', to: 'ALG' },
          { from: 'DS', to: 'ALG' },
          { from: 'DS', to: 'OS' },
          { from: 'ALG', to: 'AI' },
          { from: 'OS', to: 'AI' },
        ],
      },
    },
    {
      id: 'cycle-trap',
      label: 'Prerequisite Cycle',
      input: {
        nodes: [
          { id: 'A', label: 'A', x: 105, y: 150 },
          { id: 'B', label: 'B', x: 255, y: 150 },
          { id: 'C', label: 'C', x: 410, y: 85 },
          { id: 'D', label: 'D', x: 410, y: 215 },
        ],
        edges: [
          { from: 'A', to: 'B' },
          { from: 'B', to: 'C' },
          { from: 'C', to: 'D' },
          { from: 'D', to: 'B' },
        ],
      },
    },
  ],
  generate(input) {
    const steps: AnimationStep[] = [];
    const inDeg = new Map<string, number>();
    const adj = new Map<string, string[]>();
    for (const n of input.nodes) {
      inDeg.set(n.id, 0);
      adj.set(n.id, []);
    }
    for (const e of input.edges) {
      adj.get(e.from)?.push(e.to);
      inDeg.set(e.to, (inDeg.get(e.to) ?? 0) + 1);
    }

    const queue: string[] = [];
    const order: string[] = [];
    const removedEdges = new Set<string>();
    const edgeKey = (from: string, to: string) => `${from}->${to}`;

    const snapshot = (
      title: string,
      caption: string,
      codeLine: number,
      current?: string,
      checkingEdge?: string,
      cycleNodes?: Set<string>,
    ) => {
      const nodes = input.nodes.map((n) => {
        let state: GraphNodeState = 'unvisited';
        if (cycleNodes?.has(n.id)) state = 'current';
        else if (n.id === current) state = 'current';
        else if (order.includes(n.id)) state = 'settled';
        else if (queue.includes(n.id)) state = 'frontier';
        return {
          id: n.id,
          label: n.label,
          x: n.x,
          y: n.y,
          badge: `in:${inDeg.get(n.id) ?? 0}`,
          state,
        };
      });
      const edges = input.edges.map((e) => {
        const key = edgeKey(e.from, e.to);
        let state: GraphEdgeState = 'idle';
        if (key === checkingEdge) state = 'checking';
        else if (removedEdges.has(key)) state = 'relaxed';
        return { from: e.from, to: e.to, directed: true, state };
      });
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'graph',
          nodes,
          edges,
          trayTitle: 'Ready Queue',
          trayItems: queue.map((id, idx) => ({
            label: id,
            detail: 'in:0',
            top: idx === 0,
          })),
          aux: [
            {
              label: 'Order',
              value: order.length > 0 ? order.join(' -> ') : 'empty',
              tone: order.length === input.nodes.length ? 'good' : 'default',
            },
            {
              label: 'Remaining',
              value: String(input.nodes.length - order.length),
            },
          ],
        },
      });
    };

    snapshot(
      'Count in-degrees',
      'Count incoming prerequisite edges for every course before starting.',
      1,
    );

    for (const n of input.nodes) {
      if ((inDeg.get(n.id) ?? 0) === 0) queue.push(n.id);
    }

    snapshot(
      'Seed ready queue',
      queue.length > 0
        ? `Courses with in-degree 0 enter the ready queue: ${queue.join(', ')}.`
        : 'No course has in-degree 0, so the ready queue starts empty.',
      2,
    );

    while (queue.length > 0) {
      const u = queue.shift()!;
      order.push(u);
      snapshot(
        `Take course ${u}`,
        `Pop ${u} from the front of the queue and append it to the schedule.`,
        4,
        u,
      );

      for (const v of adj.get(u) ?? []) {
        const key = edgeKey(u, v);
        const nextDeg = (inDeg.get(v) ?? 0) - 1;
        inDeg.set(v, nextDeg);
        removedEdges.add(key);
        const becameReady = nextDeg === 0;
        if (becameReady) queue.push(v);
        snapshot(
          `Release ${u} -> ${v}`,
          becameReady
            ? `${v} drops to in-degree 0 and joins the ready queue.`
            : `${v} still needs ${nextDeg} more prerequisite${nextDeg === 1 ? '' : 's'}.`,
          becameReady ? 7 : 6,
          u,
          key,
        );
      }
    }

    const hasCycle = order.length < input.nodes.length;
    if (hasCycle) {
      const stuck = new Set(
        input.nodes.filter((n) => !order.includes(n.id)).map((n) => n.id),
      );
      snapshot(
        'Cycle detected',
        `Queue is empty with ${stuck.size} courses still blocked (${[...stuck].join(', ')}). A cycle makes a valid schedule impossible.`,
        8,
        undefined,
        undefined,
        stuck,
      );
    } else {
      snapshot(
        'Schedule complete',
        `All ${order.length} courses scheduled in valid prerequisite order: ${order.join(' -> ')}.`,
        8,
      );
    }

    return { steps, output: { order, hasCycle } };
  },
};
