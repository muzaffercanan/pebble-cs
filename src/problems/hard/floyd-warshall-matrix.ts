import type { AnimationStep, AuxItem, GridCellState, ProblemDefinition } from '../../engine/types';

interface FloydInput {
  labels: string[];
  matrix: (number | null)[][];
}

interface FloydOutput {
  distances: (number | null)[][];
  relaxations: number;
}

function fmt(val: number): string {
  return Number.isFinite(val) ? String(val) : '∞';
}

export const floydWarshallMatrix: ProblemDefinition<FloydInput, FloydOutput> = {
  slug: 'floyd-warshall-matrix',
  title: 'Floyd-Warshall All-Pairs Paths',
  hook: 'Allow one new intermediate city at a time and tighten every pair of shortest distances in a single matrix.',
  course: 'graphs-trees',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'Start with a mileage chart showing only direct roads. Then allow layovers one city at a time: for each pivot city k, ask whether flying i -> k -> j is shorter than the current best i -> j route. After testing every city as a layover, the chart holds the shortest path between all pairs.',
  timeComplexity: 'O(V^3)',
  spaceComplexity: 'O(V^2)',
  pseudocode: [
    'dist = copy of direct edge weights (0 on diagonal)',
    'for k from 0 to V - 1:',
    '  for i from 0 to V - 1:',
    '    for j from 0 to V - 1:',
    '      if dist[i][k] + dist[k][j] < dist[i][j]:',
    '        dist[i][j] = dist[i][k] + dist[k][j]',
    'return dist',
  ],
  presets: [
    {
      id: 'four-cities',
      label: 'Four-City Transit',
      input: {
        labels: ['A', 'B', 'C', 'D'],
        matrix: [
          [0, 3, null, 7],
          [8, 0, 2, null],
          [5, null, 0, 1],
          [2, null, null, 0],
        ],
      },
    },
    {
      id: 'negative-detour',
      label: 'Negative Edge Detour',
      input: {
        labels: ['A', 'B', 'C', 'D'],
        matrix: [
          [0, 5, null, 10],
          [null, 0, 3, null],
          [null, null, 0, -4],
          [2, null, null, 0],
        ],
      },
    },
    {
      id: 'one-way-island',
      label: 'One-Way Island',
      input: {
        labels: ['A', 'B', 'C', 'D'],
        matrix: [
          [0, 2, null, null],
          [null, 0, 3, 9],
          [null, null, 0, 1],
          [null, null, null, 0],
        ],
      },
    },
  ],
  generate(input) {
    const n = input.labels.length;
    const dist: number[][] = input.matrix.map((row) =>
      row.map((v) => (v === null ? Infinity : v)),
    );
    const steps: AnimationStep[] = [];
    let relaxations = 0;

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      opts?: {
        pivot?: number;
        updated?: [number, number];
        parents?: [number, number][];
        done?: boolean;
        noChange?: boolean;
      },
    ) => {
      const cells = dist.map((row, r) =>
        row.map((val, c) => {
          let state: GridCellState = 'idle';
          if (opts?.done) {
            state = Number.isFinite(val) ? 'done' : 'blocked';
          } else if (opts?.updated && opts.updated[0] === r && opts.updated[1] === c) {
            state = 'active';
          } else if (opts?.parents?.some(([pr, pc]) => pr === r && pc === c)) {
            state = 'parent';
          } else if (opts?.pivot !== undefined && (r === opts.pivot || c === opts.pivot)) {
            state = 'parent';
          } else if (!Number.isFinite(val)) {
            state = 'blocked';
          }
          return { value: fmt(val), state };
        }),
      );

      const aux: AuxItem[] = [
        {
          label: 'Pivot k',
          value: opts?.pivot !== undefined ? input.labels[opts.pivot] : opts?.done ? 'All' : '—',
          tone: opts?.pivot !== undefined ? 'highlight' : 'default',
        },
        {
          label: 'Updates',
          value: String(relaxations),
          tone: opts?.done ? 'good' : 'default',
        },
        ...(opts?.noChange ? [{ label: 'Result', value: 'No shorter route' }] : []),
      ];

      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'grid',
          rowLabels: input.labels,
          colLabels: input.labels,
          cells,
          aux,
        },
      });
    };

    pushStep(
      'Initialize direct weights',
      'Load direct edge costs into the distance matrix; missing edges start at ∞.',
      1,
    );

    for (let k = 0; k < n; k++) {
      const kName = input.labels[k];
      let pivotUpdates = 0;
      pushStep(
        `Pivot through ${kName}`,
        `Test whether routing paths through intermediate node ${kName} shortens any pair (i, j).`,
        2,
        { pivot: k },
      );

      for (let i = 0; i < n; i++) {
        if (i === k || !Number.isFinite(dist[i][k])) continue;
        for (let j = 0; j < n; j++) {
          if (j === k || i === j || !Number.isFinite(dist[k][j])) continue;
          const via = dist[i][k] + dist[k][j];
          if (via < dist[i][j]) {
            const oldStr = fmt(dist[i][j]);
            dist[i][j] = via;
            relaxations++;
            pivotUpdates++;
            pushStep(
              `Tighten ${input.labels[i]}→${input.labels[j]} via ${kName}`,
              `${input.labels[i]}→${kName} (${dist[i][k]}) + ${kName}→${input.labels[j]} (${dist[k][j]}) = ${via}, beating ${oldStr}.`,
              6,
              { updated: [i, j], parents: [[i, k], [k, j]] },
            );
          }
        }
      }

      if (pivotUpdates === 0) {
        pushStep(
          `No shortcuts via ${kName}`,
          `Routing through ${kName} did not improve any pair distance; move to the next pivot.`,
          5,
          { pivot: k, noChange: true },
        );
      }
    }

    pushStep(
      'All-pairs distances complete',
      `Finished all ${n} pivots with ${relaxations} matrix updates. Every finite cell holds the shortest path cost.`,
      7,
      { done: true },
    );

    const distances = dist.map((row) => row.map((v) => (Number.isFinite(v) ? v : null)));
    return { steps, output: { distances, relaxations } };
  },
};
