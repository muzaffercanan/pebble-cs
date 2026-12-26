import type { AnimationStep, AuxItem, GridCellState, ProblemDefinition } from '../../engine/types';

export interface RottenOrangesInput {
  grid: number[][];
}

export interface RottenOrangesOutput {
  minutes: number;
  allRotted: boolean;
  remainingFresh: number;
  waveCounts: number[];
  rottenAt: number[][];
}

const PSEUDOCODE = [
  'queue = all initial rotten cells (minute = 0); count fresh cells',
  'while queue not empty and fresh > 0:',
  '  wave = current queue length; minute += 1',
  '  for each cell in wave: check 4 orthogonal neighbors',
  '    if neighbor is fresh: mark rotted at minute, fresh -= 1, enqueue',
  'return minute if fresh == 0 else -1',
];

const DIRS: [number, number][] = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

export const rottenOrangesBfs: ProblemDefinition<RottenOrangesInput, RottenOrangesOutput> = {
  slug: 'rotten-oranges-bfs',
  title: 'Multi-Source BFS Wave Grid',
  hook: 'Drop every starting source into one queue so parallel waves race across the grid and meet at minimum time.',
  course: 'graphs-trees',
  difficulty: 'medium',
  stageKind: 'grid',
  intuition:
    'If you search from one source at a time, you have to take the minimum over every cell afterward. Seeding all initial sources into one FIFO queue at minute 0 makes every wave step advance in lockstep, so whichever wave touches a fresh square first already found the shortest path from the closest source.',
  timeComplexity: 'O(rows * cols)',
  spaceComplexity: 'O(rows * cols)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'twin-sources',
      label: 'Dual Source Meet (3x4)',
      input: {
        grid: [
          [2, 1, 1, 1],
          [1, 0, 1, 1],
          [1, 1, 1, 2],
        ],
      },
    },
    {
      id: 'isolated-pocket',
      label: 'Blocked Fresh Pocket (3x3)',
      input: {
        grid: [
          [2, 1, 1],
          [1, 1, 0],
          [0, 0, 1],
        ],
      },
    },
    {
      id: 'snake-corridor',
      label: 'Detour Around Walls (3x4)',
      input: {
        grid: [
          [2, 0, 1, 1],
          [1, 1, 1, 0],
          [1, 0, 1, 1],
        ],
      },
    },
  ],
  generate(input) {
    const rows = input.grid.length;
    const cols = input.grid[0].length;
    const board = input.grid.map((row) => [...row]);
    const rottenAt: number[][] = Array.from({ length: rows }, () => Array<number>(cols).fill(-1));
    const rowLabels = Array.from({ length: rows }, (_, r) => `r${r}`);
    const colLabels = Array.from({ length: cols }, (_, c) => `c${c}`);
    const steps: AnimationStep[] = [];

    let queue: [number, number][] = [];
    let fresh = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (board[r][c] === 2) {
          queue.push([r, c]);
          rottenAt[r][c] = 0;
        } else if (board[r][c] === 1) {
          fresh += 1;
        }
      }
    }

    const waveCounts: number[] = [queue.length];

    const buildCells = (
      parents: Set<string>,
      active: Set<string>,
      showInitSources = false,
      highlightFresh = false,
    ) =>
      board.map((row, r) =>
        row.map((cell, c) => {
          const key = `${r},${c}`;
          if (cell === 0) return { value: 'X', state: 'blocked' as GridCellState };
          if (cell === 1) {
            return { value: 'F', state: (highlightFresh ? 'active' : 'idle') as GridCellState };
          }
          if (showInitSources) return { value: 'S', state: 'active' as GridCellState };
          let state: GridCellState = 'done';
          if (parents.has(key)) state = 'parent';
          if (active.has(key)) state = 'active';
          return { value: String(rottenAt[r][c]), state };
        }),
      );

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      parents: Set<string>,
      active: Set<string>,
      aux: AuxItem[],
      showInitSources = false,
      highlightFresh = false,
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'grid',
          rowLabels,
          colLabels,
          cells: buildCells(parents, active, showInitSources, highlightFresh),
          aux,
        },
      });
    };

    pushStep(
      `Inspect ${rows}x${cols} Crate Grid`,
      `Grid starts with ${queue.length} source(s) (S), ${fresh} fresh tile(s) (F), and empty barrier gaps (X).`,
      1,
      new Set(),
      new Set(),
      [
        { label: 'Sources', value: String(queue.length) },
        { label: 'Fresh Left', value: String(fresh) },
      ],
      true,
    );

    const seedKeys = new Set(queue.map(([r, c]) => `${r},${c}`));
    pushStep(
      'Seed Multi-Source Queue (Minute 0)',
      `Push all ${queue.length} starting source(s) together at t=0 so every frontier advances at the same speed.`,
      1,
      seedKeys,
      new Set(),
      [
        { label: 'Minute', value: '0' },
        { label: 'Queue Size', value: String(queue.length), tone: 'highlight' },
        { label: 'Fresh Left', value: String(fresh) },
      ],
    );

    let minutes = 0;
    while (queue.length > 0 && fresh > 0) {
      const waveParents = new Set(queue.map(([r, c]) => `${r},${c}`));
      const nextQueue: [number, number][] = [];
      const nextKeys = new Set<string>();

      for (const [r, c] of queue) {
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          if (board[nr][nc] !== 1) continue;
          board[nr][nc] = 2;
          fresh -= 1;
          rottenAt[nr][nc] = minutes + 1;
          nextQueue.push([nr, nc]);
          nextKeys.add(`${nr},${nc}`);
        }
      }

      if (nextQueue.length === 0) break;

      minutes += 1;
      waveCounts.push(nextQueue.length);
      pushStep(
        `Minute ${minutes}: Wave Reaches ${nextQueue.length} Tile${nextQueue.length === 1 ? '' : 's'}`,
        `Current sky frontier expands 1 step orthogonally, infecting ${nextQueue.length} fresh neighbor(s) at t=${minutes}.`,
        5,
        waveParents,
        nextKeys,
        [
          { label: 'Minute', value: String(minutes), tone: 'highlight' },
          { label: 'Wave Infected', value: String(nextQueue.length), tone: 'good' },
          { label: 'Fresh Left', value: String(fresh) },
        ],
      );

      queue = nextQueue;
    }

    const allRotted = fresh === 0;
    const finalAnswer = allRotted ? minutes : -1;
    pushStep(
      allRotted ? `All Tiles Reached in ${minutes} Minute${minutes === 1 ? '' : 's'}` : `Blocked: ${fresh} Fresh Tile${fresh === 1 ? '' : 's'} Unreachable`,
      allRotted
        ? `Every fresh tile was hit by its nearest wave in ${minutes} minute(s). Numbers show each cell's arrival wave.`
        : `Queue ran empty while ${fresh} fresh tile(s) remained sealed behind empty gaps, forcing return -1.`,
      6,
      new Set(),
      new Set(),
      [
        { label: 'Result', value: String(finalAnswer), tone: allRotted ? 'good' : 'highlight' },
        { label: 'Fresh Left', value: String(fresh) },
      ],
      false,
      !allRotted,
    );

    return {
      steps,
      output: {
        minutes: finalAnswer,
        allRotted,
        remainingFresh: fresh,
        waveCounts,
        rottenAt,
      },
    };
  },
};
