import type {
  AnimationStep,
  AuxItem,
  GridCellState,
  ProblemDefinition,
} from '../../engine/types';

export interface AStarInput {
  rows: number;
  cols: number;
  start: [number, number];
  goal: [number, number];
  walls: [number, number][];
}

export interface AStarOutput {
  found: boolean;
  cost: number;
  path: [number, number][];
}

const DIRS: [number, number][] = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

function keyOf(r: number, c: number): string {
  return `${r},${c}`;
}

function manhattan(r: number, c: number, goal: [number, number]): number {
  return Math.abs(r - goal[0]) + Math.abs(c - goal[1]);
}

function buildScene(
  input: AStarInput,
  wallSet: Set<string>,
  gScore: Map<string, number>,
  fScore: Map<string, number>,
  openSet: Set<string>,
  closedSet: Set<string>,
  current: string | null,
  pathSet: Set<string>,
  aux: AuxItem[],
) {
  const startKey = keyOf(input.start[0], input.start[1]);
  const goalKey = keyOf(input.goal[0], input.goal[1]);
  const rowLabels = Array.from({ length: input.rows }, (_, r) => `r${r}`);
  const colLabels = Array.from({ length: input.cols }, (_, c) => `c${c}`);

  const cells = Array.from({ length: input.rows }, (_, r) =>
    Array.from({ length: input.cols }, (_, c) => {
      const k = keyOf(r, c);
      if (wallSet.has(k)) {
        return { value: '#', state: 'blocked' as GridCellState };
      }

      const f = fScore.get(k);
      const g = gScore.get(k);
      let value: string | number = '·';
      if (k === startKey) value = 'S';
      else if (k === goalKey) value = pathSet.has(k) ? `G(${g})` : 'G';
      else if (pathSet.has(k)) value = `*${g}`;
      else if (f !== undefined) value = f;

      let state: GridCellState = 'idle';
      if (pathSet.size > 0) {
        if (pathSet.has(k)) state = 'done';
        else if (closedSet.has(k)) state = 'parent';
      } else if (k === current) {
        state = 'active';
      } else if (closedSet.has(k)) {
        state = 'done';
      } else if (openSet.has(k)) {
        state = 'parent';
      }

      return { value, state };
    }),
  );

  return { kind: 'grid' as const, rowLabels, colLabels, cells, aux };
}

export const aStarGridPath: ProblemDefinition<AStarInput, AStarOutput> = {
  slug: 'a-star-grid-path',
  title: 'A* Heuristic Grid Pathfinder',
  hook: 'Find the shortest grid path by always expanding the cell with the lowest f = g + h score.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'Imagine walking through city blocks with a compass pointing toward your destination. Each cell tracks how far you already walked (g) plus the straight Manhattan distance left (h). Because Manhattan distance never overestimates a 4-way grid path, pulling the smallest g + h cell guarantees the first time you touch the goal is optimal.',
  timeComplexity: 'O(E log V)',
  spaceComplexity: 'O(V)',
  pseudocode: [
    'g[start] = 0; f[start] = h(start, goal)',
    'open = {start}; closed = {}',
    'while open is not empty:',
    '  u = argmin f[n] for n in open',
    '  if u == goal: return reconstructPath(u)',
    '  move u to closed; for each open neighbor v:',
    '    if g[u] + 1 < g[v]: update g[v], f[v], parent[v]',
  ],
  presets: [
    {
      id: 'wall-detour',
      label: 'Wall Detour (4x5)',
      input: {
        rows: 4,
        cols: 5,
        start: [0, 0],
        goal: [0, 4],
        walls: [
          [0, 2],
          [1, 2],
          [2, 2],
        ],
      },
    },
    {
      id: 'u-pocket',
      label: 'Dead-End Pocket (5x5)',
      input: {
        rows: 5,
        cols: 5,
        start: [2, 0],
        goal: [2, 4],
        walls: [
          [1, 1],
          [1, 2],
          [2, 2],
          [3, 2],
          [3, 1],
        ],
      },
    },
    {
      id: 'blocked-goal',
      label: 'Unreachable Goal (4x4)',
      input: {
        rows: 4,
        cols: 4,
        start: [0, 0],
        goal: [3, 3],
        walls: [
          [0, 2],
          [1, 2],
          [2, 2],
          [3, 2],
        ],
      },
    },
  ],
  generate(input) {
    const steps: AnimationStep[] = [];
    const wallSet = new Set(input.walls.map(([r, c]) => keyOf(r, c)));
    const startKey = keyOf(input.start[0], input.start[1]);
    const goalKey = keyOf(input.goal[0], input.goal[1]);

    const gScore = new Map<string, number>([[startKey, 0]]);
    const fScore = new Map<string, number>([
      [startKey, manhattan(input.start[0], input.start[1], input.goal)],
    ]);
    const parent = new Map<string, string>();
    const openSet = new Set<string>([startKey]);
    const closedSet = new Set<string>();
    const emptyPath = new Set<string>();

    steps.push({
      title: 'Seed Start Cell',
      caption: `Set g(S) = 0 and f(S) = h(S, G) = ${fScore.get(startKey)} using Manhattan distance.`,
      codeLine: 1,
      scene: buildScene(input, wallSet, gScore, fScore, openSet, closedSet, startKey, emptyPath, [
        { label: 'Start', value: `(${input.start[0]},${input.start[1]})`, tone: 'highlight' },
        { label: 'Open', value: '1' },
        { label: 'Closed', value: '0' },
      ]),
    });

    while (openSet.size > 0) {
      let currentKey = '';
      let bestF = Infinity;
      let bestH = Infinity;

      for (const k of openSet) {
        const f = fScore.get(k) ?? Infinity;
        const [r, c] = k.split(',').map(Number);
        const h = manhattan(r, c, input.goal);
        if (f < bestF || (f === bestF && h < bestH)) {
          bestF = f;
          bestH = h;
          currentKey = k;
        }
      }

      const [cr, cc] = currentKey.split(',').map(Number);
      const cg = gScore.get(currentKey) ?? 0;

      if (currentKey === goalKey) {
        const path: [number, number][] = [];
        let cur: string | undefined = goalKey;
        while (cur) {
          const [pr, pc] = cur.split(',').map(Number);
          path.push([pr, pc]);
          cur = parent.get(cur);
        }
        path.reverse();
        const pathSet = new Set(path.map(([r, c]) => keyOf(r, c)));

        steps.push({
          title: 'Goal Reached Optimally',
          caption: `Popped goal (${cr},${cc}) with minimum cost ${cg}. Reconstructed shortest path of ${path.length - 1} steps.`,
          codeLine: 5,
          scene: buildScene(input, wallSet, gScore, fScore, openSet, closedSet, currentKey, pathSet, [
            { label: 'Path Cost', value: `${cg}`, tone: 'good' },
            { label: 'Expanded', value: `${closedSet.size + 1}` },
            { label: 'Open Left', value: `${openSet.size - 1}` },
          ]),
        });

        return { steps, output: { found: true, cost: cg, path } };
      }

      openSet.delete(currentKey);
      closedSet.add(currentKey);
      const updated: string[] = [];

      for (const [dr, dc] of DIRS) {
        const nr = cr + dr;
        const nc = cc + dc;
        if (nr < 0 || nr >= input.rows || nc < 0 || nc >= input.cols) continue;
        const nk = keyOf(nr, nc);
        if (wallSet.has(nk) || closedSet.has(nk)) continue;

        const tentativeG = cg + 1;
        if (tentativeG < (gScore.get(nk) ?? Infinity)) {
          parent.set(nk, currentKey);
          gScore.set(nk, tentativeG);
          const nf = tentativeG + manhattan(nr, nc, input.goal);
          fScore.set(nk, nf);
          openSet.add(nk);
          updated.push(`(${nr},${nc})->f=${nf}`);
        }
      }

      steps.push({
        title: `Expand (${cr},${cc})`,
        caption:
          updated.length > 0
            ? `Popped (${cr},${cc}) with f=${bestF} (g=${cg}+h=${bestH}). Updated: ${updated.join(', ')}.`
            : `Popped (${cr},${cc}) with f=${bestF} (g=${cg}+h=${bestH}). No neighbors improved.`,
        codeLine: updated.length > 0 ? 7 : 6,
        scene: buildScene(input, wallSet, gScore, fScore, openSet, closedSet, currentKey, emptyPath, [
          { label: 'Current', value: `(${cr},${cc}) f=${bestF}`, tone: 'highlight' },
          { label: 'Open', value: `${openSet.size}` },
          { label: 'Closed', value: `${closedSet.size}` },
        ]),
      });
    }

    steps.push({
      title: 'No Path Exists',
      caption: 'The open set is empty before reaching the goal, so walls completely separate start from goal.',
      codeLine: 3,
      scene: buildScene(input, wallSet, gScore, fScore, openSet, closedSet, null, emptyPath, [
        { label: 'Result', value: 'Unreachable', tone: 'highlight' },
        { label: 'Expanded', value: `${closedSet.size}` },
        { label: 'Open', value: '0' },
      ]),
    });

    return { steps, output: { found: false, cost: -1, path: [] } };
  },
};
