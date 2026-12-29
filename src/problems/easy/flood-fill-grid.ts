import type {
  AnimationStep,
  AuxItem,
  GridCellState,
  ProblemDefinition,
} from '../../engine/types';

export interface FloodFillInput {
  grid: number[][];
  sr: number;
  sc: number;
  newColor: number;
}

export interface FloodFillOutput {
  grid: number[][];
  paintedCount: number;
  origColor: number;
  skippedSameColor: boolean;
}

const PSEUDOCODE = [
  'orig = grid[sr][sc]; if orig == newColor: return grid',
  'grid[sr][sc] = newColor; queue = [(sr, sc)]',
  'while queue is not empty:',
  '  (r, c) = queue.popFront()',
  '  for (nr, nc) in 4-neighbors(r, c):',
  '    if inBounds and grid[nr][nc] == orig: paint & enqueue',
];

const DIRS: [number, number][] = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

export const floodFillGrid: ProblemDefinition<FloodFillInput, FloodFillOutput> = {
  slug: 'flood-fill-grid',
  title: 'Flood Fill Paint Bucket Grid',
  hook: 'Dip the paint bucket at one pixel and spread the new color across every edge-connected match.',
  course: 'graphs-trees',
  difficulty: 'easy',
  stageKind: 'grid',
  intuition:
    'Read the starting pixel color first. Push that cell onto a queue and recolor it immediately so nobody visits it twice. Each time you pop a cell, paint any of its four edge neighbors that still hold the original color and enqueue them—different colors act like walls, and if the start cell already holds the new color you stop right away to avoid an infinite loop.',
  timeComplexity: 'O(rows * cols)',
  spaceComplexity: 'O(rows * cols)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'connected-region',
      label: 'Connected Basin (3x4)',
      input: {
        grid: [
          [1, 1, 2, 0],
          [1, 1, 0, 2],
          [0, 1, 2, 2],
        ],
        sr: 1,
        sc: 1,
        newColor: 3,
      },
    },
    {
      id: 'diagonal-blocked',
      label: 'Diagonal Island Blocked (3x3)',
      input: {
        grid: [
          [1, 1, 0],
          [1, 0, 1],
          [0, 1, 1],
        ],
        sr: 0,
        sc: 0,
        newColor: 4,
      },
    },
    {
      id: 'same-color-noop',
      label: 'Already Target Color (No-Op)',
      input: {
        grid: [
          [2, 2, 1],
          [2, 1, 1],
          [0, 2, 2],
        ],
        sr: 0,
        sc: 1,
        newColor: 2,
      },
    },
  ],
  generate(input) {
    const rows = input.grid.length;
    const cols = input.grid[0].length;
    const board = input.grid.map((row) => [...row]);
    const origColor = board[input.sr][input.sc];
    const { sr, sc, newColor } = input;
    const rowLabels = Array.from({ length: rows }, (_, r) => `r${r}`);
    const colLabels = Array.from({ length: cols }, (_, c) => `c${c}`);
    const steps: AnimationStep[] = [];

    const painted = new Set<string>();
    const inQueue = new Set<string>();
    const queue: [number, number][] = [];

    const buildCells = (activeKey: string | null) =>
      board.map((row, r) =>
        row.map((val, c) => {
          const key = `${r},${c}`;
          let state: GridCellState = 'idle';
          if (key === activeKey) state = 'active';
          else if (inQueue.has(key)) state = 'parent';
          else if (painted.has(key)) state = 'done';
          else if (val !== origColor) state = 'blocked';
          return { value: val, state };
        }),
      );

    const formatQueue = () =>
      queue.length > 0 ? queue.map(([r, c]) => `(${r},${c})`).join(' ') : 'empty';

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      activeKey: string | null,
      extraAux: AuxItem[] = [],
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'grid',
          rowLabels,
          colLabels,
          cells: buildCells(activeKey),
          aux: [
            { label: 'Target', value: `(${sr},${sc}) : ${origColor} -> ${newColor}` },
            { label: 'Painted', value: String(painted.size), tone: painted.size > 0 ? 'good' : 'default' },
            ...extraAux,
          ],
        },
      });
    };

    pushStep(
      `Inspect Start Pixel (${sr},${sc})`,
      `Start pixel (${sr},${sc}) has color ${origColor}, and the bucket wants to paint color ${newColor}. Coral tiles hold other colors that block the flood.`,
      1,
      `${sr},${sc}`,
      [{ label: 'Queue', value: 'empty' }],
    );

    if (origColor === newColor) {
      pushStep(
        'Already Target Color — Stop Immediately',
        `Because grid[${sr}][${sc}] already equals ${newColor}, no connected tile changes. Returning right away also prevents re-visiting the same pixels forever.`,
        1,
        null,
        [{ label: 'Result', value: '0 tiles changed', tone: 'highlight' }],
      );
      return {
        steps,
        output: {
          grid: board,
          paintedCount: 0,
          origColor,
          skippedSameColor: true,
        },
      };
    }

    board[sr][sc] = newColor;
    painted.add(`${sr},${sc}`);
    queue.push([sr, sc]);
    inQueue.add(`${sr},${sc}`);

    pushStep(
      `Paint Seed (${sr},${sc}) -> ${newColor}`,
      `Recolor (${sr},${sc}) from ${origColor} to ${newColor} right when pushing it onto the queue so no neighbor can enqueue it again.`,
      2,
      null,
      [{ label: 'Queue', value: formatQueue(), tone: 'highlight' }],
    );

    while (queue.length > 0) {
      const [r, c] = queue.shift()!;
      const curKey = `${r},${c}`;
      inQueue.delete(curKey);
      const added: string[] = [];

      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (board[nr][nc] !== origColor) continue;
        board[nr][nc] = newColor;
        const nKey = `${nr},${nc}`;
        painted.add(nKey);
        queue.push([nr, nc]);
        inQueue.add(nKey);
        added.push(`(${nr},${nc})`);
      }

      pushStep(
        added.length > 0
          ? `Expand (${r},${c}) -> Paint ${added.join(', ')}`
          : `Pop (${r},${c}) — No Matching Neighbors`,
        added.length > 0
          ? `Pop (${r},${c}) and check its 4 orthogonal sides: ${added.join(', ')} still held ${origColor}, so paint them ${newColor} and push to queue.`
          : `Pop (${r},${c}) and check all 4 orthogonal neighbors: every side is either out of bounds, another color, or already painted ${newColor}.`,
        added.length > 0 ? 6 : 4,
        curKey,
        [{ label: 'Queue', value: formatQueue() }],
      );
    }

    pushStep(
      `Flood Fill Complete (${painted.size} Tiles Painted)`,
      `Queue is empty. All ${painted.size} edge-connected tiles reachable from (${sr},${sc}) now hold color ${newColor}.`,
      3,
      null,
      [{ label: 'Result', value: `${painted.size} tiles -> ${newColor}`, tone: 'good' }],
    );

    return {
      steps,
      output: {
        grid: board,
        paintedCount: painted.size,
        origColor,
        skippedSameColor: false,
      },
    };
  },
};
