import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphEdgeView,
  GraphNodeState,
  GraphNodeView,
  ProblemDefinition,
} from '../../engine/types';

export interface BipartiteNode {
  id: string;
  x: number;
  y: number;
}

export interface BipartiteInput {
  nodes: BipartiteNode[];
  edges: [string, string][];
}

export interface BipartiteOutput {
  isBipartite: boolean;
  colorA: string[];
  colorB: string[];
  conflictEdge?: [string, string];
}

type GroupColor = 'A' | 'B';

const PSEUDOCODE = [
  'color = {}',
  'for each uncolored node s:',
  '  color[s] = A; queue = [s]',
  '  while queue is not empty:',
  '    u = queue.dequeue()',
  '    for each neighbor v of u:',
  '      if v uncolored: color[v] = opposite(color[u]); enqueue(v)',
  '      else if color[v] == color[u]: return NOT BIPARTITE',
];

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export const bipartiteTwoColor: ProblemDefinition<BipartiteInput, BipartiteOutput> = {
  slug: 'bipartite-two-color',
  title: 'Bipartite Graph Two-Coloring',
  hook: 'Assign alternating A and B colors via BFS to test whether every edge connects opposite groups.',
  course: 'graphs-trees',
  difficulty: 'medium',
  stageKind: 'graph',
  intuition:
    'Imagine seating guests at two tables so that no two rivals sit at the same table. ' +
    'Pick a guest for Table A, then send all of their rivals to Table B, and their rivals back to Table A in waves. ' +
    'If you ever meet an edge whose endpoints already share a table, an odd-length cycle makes two-coloring impossible.',
  timeComplexity: 'O(V + E)',
  spaceComplexity: 'O(V)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'valid-hex',
      label: 'Even cycle + chord (bipartite)',
      input: {
        nodes: [
          { id: 'A', x: 115, y: 85 },
          { id: 'B', x: 280, y: 70 },
          { id: 'C', x: 445, y: 85 },
          { id: 'D', x: 445, y: 205 },
          { id: 'E', x: 280, y: 220 },
          { id: 'F', x: 115, y: 205 },
        ],
        edges: [
          ['A', 'B'],
          ['B', 'C'],
          ['C', 'D'],
          ['D', 'E'],
          ['E', 'F'],
          ['F', 'A'],
          ['B', 'E'],
        ],
      },
    },
    {
      id: 'odd-triangle',
      label: 'Odd triangle trap (conflict)',
      input: {
        nodes: [
          { id: 'A', x: 110, y: 145 },
          { id: 'B', x: 250, y: 75 },
          { id: 'C', x: 250, y: 215 },
          { id: 'D', x: 390, y: 75 },
          { id: 'E', x: 455, y: 190 },
        ],
        edges: [
          ['A', 'B'],
          ['A', 'C'],
          ['B', 'C'],
          ['B', 'D'],
          ['D', 'E'],
        ],
      },
    },
    {
      id: 'disconnected',
      label: 'Two components (bipartite)',
      input: {
        nodes: [
          { id: 'A', x: 105, y: 90 },
          { id: 'B', x: 215, y: 90 },
          { id: 'C', x: 160, y: 205 },
          { id: 'D', x: 355, y: 95 },
          { id: 'E', x: 455, y: 195 },
        ],
        edges: [
          ['A', 'B'],
          ['B', 'C'],
          ['D', 'E'],
        ],
      },
    },
  ],
  generate(input) {
    const adj = new Map<string, string[]>();
    for (const node of input.nodes) {
      adj.set(node.id, []);
    }
    for (const [u, v] of input.edges) {
      adj.get(u)?.push(v);
      adj.get(v)?.push(u);
    }

    const colors = new Map<string, GroupColor>();
    const checkedEdges = new Set<string>();
    const queue: string[] = [];
    const steps: AnimationStep[] = [];
    let conflictEdge: [string, string] | undefined;

    function buildNodes(currentId?: string, conflictIds?: Set<string>): GraphNodeView[] {
      const inQueue = new Set(queue);
      return input.nodes.map((node): GraphNodeView => {
        const col = colors.get(node.id);
        let state: GraphNodeState = 'unvisited';
        if (conflictIds?.has(node.id) || node.id === currentId) {
          state = 'current';
        } else if (inQueue.has(node.id)) {
          state = 'frontier';
        } else if (col === 'A') {
          state = 'settled';
        } else if (col === 'B') {
          state = 'path';
        }
        return {
          id: node.id,
          label: node.id,
          x: node.x,
          y: node.y,
          badge: col,
          state,
        };
      });
    }

    function buildEdges(activeEdge?: [string, string], conflict?: [string, string]): GraphEdgeView[] {
      const activeKey = activeEdge ? edgeKey(activeEdge[0], activeEdge[1]) : undefined;
      const conflictKey = conflict ? edgeKey(conflict[0], conflict[1]) : undefined;
      return input.edges.map(([from, to]): GraphEdgeView => {
        const key = edgeKey(from, to);
        let state: GraphEdgeState = 'idle';
        if (key === conflictKey) {
          state = 'path';
        } else if (key === activeKey) {
          state = 'checking';
        } else if (checkedEdges.has(key)) {
          state = 'relaxed';
        }
        return { from, to, state };
      });
    }

    function buildTray() {
      return queue.map((id, idx) => ({
        label: id,
        detail: `Group ${colors.get(id) ?? '?'}`,
        top: idx === 0,
      }));
    }

    function buildAux(status: string, statusTone: AuxItem['tone'] = 'default'): AuxItem[] {
      const groupA = input.nodes.filter((n) => colors.get(n.id) === 'A').map((n) => n.id);
      const groupB = input.nodes.filter((n) => colors.get(n.id) === 'B').map((n) => n.id);
      return [
        { label: 'Group A', value: groupA.length ? groupA.join(', ') : '-' },
        { label: 'Group B', value: groupB.length ? groupB.join(', ') : '-' },
        { label: 'Status', value: status, tone: statusTone },
      ];
    }

    steps.push({
      title: 'Initialize uncolored graph',
      caption: `All ${input.nodes.length} vertices start uncolored. We will run BFS to assign alternating A and B labels.`,
      codeLine: 1,
      scene: {
        kind: 'graph',
        nodes: buildNodes(),
        edges: buildEdges(),
        trayTitle: 'BFS Queue',
        trayItems: [],
        aux: buildAux('Scanning'),
      },
    });

    for (const startNode of input.nodes) {
      if (colors.has(startNode.id)) continue;

      colors.set(startNode.id, 'A');
      queue.push(startNode.id);

      steps.push({
        title: `Seed component at ${startNode.id}`,
        caption: `Vertex ${startNode.id} is uncolored, so assign it Group A and push it onto the BFS queue.`,
        codeLine: 3,
        scene: {
          kind: 'graph',
          nodes: buildNodes(startNode.id),
          edges: buildEdges(),
          trayTitle: 'BFS Queue',
          trayItems: buildTray(),
          aux: buildAux('Coloring', 'highlight'),
        },
      });

      while (queue.length > 0 && !conflictEdge) {
        const u = queue.shift()!;
        const uColor = colors.get(u)!;
        const oppColor: GroupColor = uColor === 'A' ? 'B' : 'A';

        for (const v of adj.get(u) ?? []) {
          const vColor = colors.get(v);
          if (!vColor) {
            colors.set(v, oppColor);
            queue.push(v);
            checkedEdges.add(edgeKey(u, v));
            steps.push({
              title: `Color ${v} as Group ${oppColor}`,
              caption: `Edge (${u}, ${v}): ${u} is Group ${uColor}, so neighbor ${v} must take opposite Group ${oppColor}.`,
              codeLine: 7,
              scene: {
                kind: 'graph',
                nodes: buildNodes(u),
                edges: buildEdges([u, v]),
                trayTitle: 'BFS Queue',
                trayItems: buildTray(),
                aux: buildAux('Coloring', 'highlight'),
              },
            });
          } else if (vColor === uColor) {
            conflictEdge = [u, v];
            steps.push({
              title: `Conflict on edge (${u}, ${v})`,
              caption: `Both ${u} and ${v} are already in Group ${uColor}! This odd cycle proves the graph is not bipartite.`,
              codeLine: 8,
              scene: {
                kind: 'graph',
                nodes: buildNodes(undefined, new Set([u, v])),
                edges: buildEdges(undefined, [u, v]),
                trayTitle: 'BFS Queue',
                trayItems: buildTray(),
                aux: buildAux('Conflict!', 'highlight'),
              },
            });
            break;
          } else {
            const key = edgeKey(u, v);
            if (!checkedEdges.has(key)) {
              checkedEdges.add(key);
              steps.push({
                title: `Verify edge (${u}, ${v})`,
                caption: `${u} (Group ${uColor}) and ${v} (Group ${vColor}) already have opposite colors, so edge (${u}, ${v}) is valid.`,
                codeLine: 6,
                scene: {
                  kind: 'graph',
                  nodes: buildNodes(u),
                  edges: buildEdges([u, v]),
                  trayTitle: 'BFS Queue',
                  trayItems: buildTray(),
                  aux: buildAux('Valid edge'),
                },
              });
            }
          }
        }
      }

      if (conflictEdge) break;
    }

    const colorA = input.nodes.filter((n) => colors.get(n.id) === 'A').map((n) => n.id);
    const colorB = input.nodes.filter((n) => colors.get(n.id) === 'B').map((n) => n.id);
    const isBipartite = !conflictEdge;

    if (isBipartite) {
      steps.push({
        title: 'Graph is bipartite',
        caption: `Every edge bridges Group A (${colorA.join(', ')}) and Group B (${colorB.join(', ')}) with zero conflicts.`,
        codeLine: 2,
        scene: {
          kind: 'graph',
          nodes: buildNodes(),
          edges: buildEdges(),
          trayTitle: 'BFS Queue',
          trayItems: [],
          aux: buildAux('Bipartite', 'good'),
        },
      });
    }

    return {
      steps,
      output: { isBipartite, colorA, colorB, conflictEdge },
    };
  },
};
