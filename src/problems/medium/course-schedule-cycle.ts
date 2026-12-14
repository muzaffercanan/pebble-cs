import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphNodeState,
  GraphScene,
  ProblemDefinition,
} from '../../engine/types';

export interface CourseNodeSpec {
  id: string;
  x: number;
  y: number;
}

export interface CourseCycleInput {
  nodes: CourseNodeSpec[];
  edges: [string, string][];
}

export interface CourseCycleOutput {
  canFinish: boolean;
  hasCycle: boolean;
  cycleEdge: [string, string] | null;
  order: string[];
}

type Color = 0 | 1 | 2; // 0 = White (unvisited), 1 = Gray (on stack), 2 = Black (done)

export const courseScheduleCycle: ProblemDefinition<CourseCycleInput, CourseCycleOutput> = {
  slug: 'course-schedule-cycle',
  title: 'DFS Cycle Check (3-Color)',
  hook: 'Paint courses White, Gray, and Black during DFS to spot circular prerequisites the moment an arrow hits an active Gray ancestor.',
  course: 'graphs-trees',
  difficulty: 'medium',
  stageKind: 'graph',
  intuition:
    'In a directed graph, visiting an already-seen node does not always mean a loop—two paths can merge safely into a finished Black node. A true cycle happens only when DFS follows an arrow back onto a Gray node still sitting on the current call stack. Three colors separate active ancestors (Gray) from safely completed subtrees (Black).',
  timeComplexity: 'O(V + E)',
  spaceComplexity: 'O(V)',
  pseudocode: [
    'color[u] = WHITE for all nodes',
    'for each node s: if color[s] == WHITE: dfs(s)',
    'dfs(u): color[u] = GRAY; stack.push(u)',
    '  for each edge u -> v:',
    '    if color[v] == GRAY: return CYCLE_FOUND',
    '    if color[v] == WHITE: dfs(v)',
    '  color[u] = BLACK; stack.pop(); postOrder.push(u)',
  ],
  presets: [
    {
      id: 'clean-curriculum',
      label: 'Valid 6-course DAG',
      input: {
        nodes: [
          { id: 'CS1', x: 85, y: 85 },
          { id: 'MTH', x: 85, y: 205 },
          { id: 'DS', x: 225, y: 85 },
          { id: 'ALG', x: 225, y: 205 },
          { id: 'OS', x: 365, y: 85 },
          { id: 'ML', x: 475, y: 145 },
        ],
        edges: [
          ['CS1', 'DS'],
          ['MTH', 'ALG'],
          ['DS', 'ALG'],
          ['DS', 'OS'],
          ['ALG', 'ML'],
          ['OS', 'ML'],
        ],
      },
    },
    {
      id: 'deadlock-loop',
      label: 'Circular dependency trap',
      input: {
        nodes: [
          { id: 'C1', x: 85, y: 145 },
          { id: 'C2', x: 215, y: 75 },
          { id: 'C3', x: 365, y: 75 },
          { id: 'C4', x: 365, y: 215 },
          { id: 'C5', x: 215, y: 215 },
        ],
        edges: [
          ['C1', 'C2'],
          ['C2', 'C3'],
          ['C3', 'C4'],
          ['C4', 'C5'],
          ['C5', 'C2'],
        ],
      },
    },
    {
      id: 'branch-cycle',
      label: 'Safe branch then late cycle',
      input: {
        nodes: [
          { id: 'A', x: 85, y: 145 },
          { id: 'B', x: 215, y: 75 },
          { id: 'C', x: 215, y: 215 },
          { id: 'D', x: 365, y: 75 },
          { id: 'E', x: 465, y: 215 },
        ],
        edges: [
          ['A', 'B'],
          ['B', 'D'],
          ['A', 'C'],
          ['C', 'E'],
          ['E', 'C'],
        ],
      },
    },
  ],
  generate(input) {
    const adj = new Map<string, string[]>();
    for (const n of input.nodes) adj.set(n.id, []);
    for (const [u, v] of input.edges) adj.get(u)?.push(v);

    const color = new Map<string, Color>();
    for (const n of input.nodes) color.set(n.id, 0);

    const stack: string[] = [];
    const postOrder: string[] = [];
    const safeEdges = new Set<string>();
    const steps: AnimationStep[] = [];
    let cycleEdge: [string, string] | null = null;

    const scene = (opts: {
      current?: string;
      activeEdge?: [string, string];
      conflict?: [string, string];
      status: string;
      tone?: AuxItem['tone'];
    }): GraphScene => {
      const { current, activeEdge, conflict, status, tone = 'default' } = opts;
      return {
        kind: 'graph',
        nodes: input.nodes.map((n) => {
          const c = color.get(n.id) ?? 0;
          let state: GraphNodeState = 'unvisited';
          if (conflict && (conflict[0] === n.id || conflict[1] === n.id)) state = 'path';
          else if (n.id === current) state = 'current';
          else if (c === 1) state = 'frontier';
          else if (c === 2) state = 'settled';

          const badge =
            conflict && (conflict[0] === n.id || conflict[1] === n.id)
              ? 'LOOP'
              : c === 0
                ? 'W'
                : c === 1
                  ? 'G'
                  : 'B';
          return { id: n.id, label: n.id, x: n.x, y: n.y, badge, state };
        }),
        edges: input.edges.map(([u, v]) => {
          let state: GraphEdgeState = 'idle';
          if (conflict && conflict[0] === u && conflict[1] === v) state = 'path';
          else if (activeEdge && activeEdge[0] === u && activeEdge[1] === v) state = 'checking';
          else if (safeEdges.has(`${u}->${v}`)) state = 'relaxed';
          return { from: u, to: v, directed: true, state };
        }),
        trayTitle: 'DFS Call Stack',
        trayItems: [...stack].reverse().map((id, idx) => ({
          label: id,
          detail: idx === 0 ? 'active' : 'Gray',
          top: idx === 0,
        })),
        aux: [
          { label: 'Status', value: status, tone },
          { label: 'Finished', value: postOrder.length ? [...postOrder].reverse().join(' → ') : '—' },
        ],
      };
    };

    steps.push({
      title: 'Color all courses White',
      caption: 'Every node starts White (unvisited). Gray means currently on the call stack; Black means completely safe.',
      codeLine: 1,
      scene: scene({ status: 'All White' }),
    });

    const dfs = (u: string): boolean => {
      color.set(u, 1);
      stack.push(u);
      steps.push({
        title: `Enter ${u} (paint Gray)`,
        caption: `Push ${u} onto the call stack and mark it Gray while its downstream courses are checked.`,
        codeLine: 3,
        scene: scene({ current: u, status: `Exploring ${u}`, tone: 'highlight' }),
      });

      for (const v of adj.get(u) ?? []) {
        const vc = color.get(v) ?? 0;
        if (vc === 1) {
          cycleEdge = [u, v];
          steps.push({
            title: `Back-edge ${u} -> ${v} hits Gray node`,
            caption: `${v} is still Gray on the call stack! Edge ${u} -> ${v} closes a prerequisite cycle, so no valid schedule exists.`,
            codeLine: 5,
            scene: scene({ current: u, conflict: [u, v], status: 'Cycle Detected!', tone: 'highlight' }),
          });
          return false;
        }
        if (vc === 2) {
          safeEdges.add(`${u}->${v}`);
          steps.push({
            title: `Skip Black node ${v}`,
            caption: `${v} is already Black (fully verified), so edge ${u} -> ${v} cannot form a cycle.`,
            codeLine: 4,
            scene: scene({ current: u, activeEdge: [u, v], status: `${v} is safe` }),
          });
          continue;
        }

        safeEdges.add(`${u}->${v}`);
        steps.push({
          title: `Follow ${u} -> ${v}`,
          caption: `Neighbor ${v} is White, so recurse deeper along ${u} -> ${v}.`,
          codeLine: 6,
          scene: scene({ current: u, activeEdge: [u, v], status: `Descend to ${v}` }),
        });
        if (!dfs(v)) return false;
      }

      stack.pop();
      color.set(u, 2);
      postOrder.push(u);
      steps.push({
        title: `Finish ${u} (paint Black)`,
        caption: `All paths out of ${u} are clear. Pop ${u} from the stack and lock it Black.`,
        codeLine: 7,
        scene: scene({ current: stack[stack.length - 1], status: `Settled ${u}` }),
      });
      return true;
    };

    let ok = true;
    for (const n of input.nodes) {
      if ((color.get(n.id) ?? 0) === 0) {
        if (!dfs(n.id)) {
          ok = false;
          break;
        }
      }
    }

    const order = ok ? [...postOrder].reverse() : [];
    if (ok) {
      steps.push({
        title: 'Schedule verified (acyclic)',
        caption: `Every course turned Black with zero back-edges. Valid order: ${order.join(' -> ')}.`,
        codeLine: 2,
        scene: scene({ status: 'Valid DAG', tone: 'good' }),
      });
    }

    return {
      steps,
      output: {
        canFinish: ok,
        hasCycle: !ok,
        cycleEdge,
        order,
      },
    };
  },
};
