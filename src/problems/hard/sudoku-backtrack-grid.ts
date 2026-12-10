import type {
  AnimationStep,
  AuxItem,
  GridCellState,
  ProblemDefinition,
} from '../../engine/types';

export interface SudokuInput {
  board: number[][];
}

export interface SudokuOutput {
  solved: boolean;
  board: number[][];
  backtracks: number;
}

const SIZE = 4;
const BOX = 2;

export const sudokuBacktrackGrid: ProblemDefinition<SudokuInput, SudokuOutput> = {
  slug: 'sudoku-backtrack-grid',
  title: 'Sudoku Constraint Backtracker',
  hook: 'Fill empty squares using row, column, and 2x2 box constraints, rewinding guesses whenever a cell runs out of legal digits.',
  course: 'algorithms-dsa',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'Instead of guessing whole boards blindly, inspect each empty square against the digits already locked in its row, column, and 2x2 box. Place the smallest legal digit and advance; if a future square hits zero legal options, erase the last guess and try the next candidate.',
  timeComplexity: 'O(4^k)',
  spaceComplexity: 'O(k)',
  pseudocode: [
    'function solve():',
    '  (r, c) = findFirstEmpty()',
    '  if none left: return true',
    '  for d = 1 to 4:',
    '    if isLegal(r, c, d):',
    '      board[r][c] = d',
    '      if solve(): return true',
    '      board[r][c] = 0  // backtrack',
    '  return false',
  ],
  presets: [
    {
      id: 'backtrack-twist',
      label: '4x4 Backtrack Twist',
      input: {
        board: [
          [0, 0, 0, 3],
          [0, 3, 2, 4],
          [3, 1, 4, 0],
          [4, 0, 0, 1],
        ],
      },
    },
    {
      id: 'clean-cascade',
      label: '4x4 Clean Cascade',
      input: {
        board: [
          [0, 3, 0, 2],
          [0, 0, 1, 0],
          [2, 0, 0, 1],
          [3, 1, 2, 0],
        ],
      },
    },
    {
      id: 'unsolvable-conflict',
      label: '4x4 Conflict Proof',
      input: {
        board: [
          [0, 2, 3, 0],
          [3, 0, 0, 2],
          [2, 0, 0, 1],
          [0, 3, 2, 0],
        ],
      },
    },
  ],
  generate(input) {
    const fixed = input.board.map((row) => row.map((v) => v !== 0));
    const board = input.board.map((row) => [...row]);
    const rowLabels = ['r0', 'r1', 'r2', 'r3'];
    const colLabels = ['c0', 'c1', 'c2', 'c3'];
    const steps: AnimationStep[] = [];
    let backtracks = 0;

    const legalDigits = (r: number, c: number): number[] => {
      const used = new Set<number>();
      for (let k = 0; k < SIZE; k++) {
        if (board[r][k] !== 0) used.add(board[r][k]);
        if (board[k][c] !== 0) used.add(board[k][c]);
      }
      const br = Math.floor(r / BOX) * BOX;
      const bc = Math.floor(c / BOX) * BOX;
      for (let dr = 0; dr < BOX; dr++) {
        for (let dc = 0; dc < BOX; dc++) {
          if (board[br + dr][bc + dc] !== 0) used.add(board[br + dr][bc + dc]);
        }
      }
      const out: number[] = [];
      for (let d = 1; d <= SIZE; d++) {
        if (!used.has(d)) out.push(d);
      }
      return out;
    };

    const findEmpty = (): [number, number] | null => {
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (board[r][c] === 0) return [r, c];
        }
      }
      return null;
    };

    const filledCount = (): number =>
      board.reduce((sum, row) => sum + row.filter((v) => v !== 0).length, 0);

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      opts?: {
        activeCell?: [number, number];
        blockedCell?: [number, number];
        candidates?: string;
        solved?: boolean;
      },
    ) => {
      const cells = board.map((row, r) =>
        row.map((val, c) => {
          let state: GridCellState = 'idle';
          if (opts?.blockedCell && opts.blockedCell[0] === r && opts.blockedCell[1] === c) {
            state = 'blocked';
          } else if (opts?.activeCell && opts.activeCell[0] === r && opts.activeCell[1] === c) {
            state = 'active';
          } else if (fixed[r][c]) {
            state = 'parent';
          } else if (val !== 0) {
            state = 'done';
          }
          const display =
            opts?.blockedCell && opts.blockedCell[0] === r && opts.blockedCell[1] === c && val === 0
              ? 'X'
              : val === 0
                ? '·'
                : val;
          return { value: display, state };
        }),
      );

      const aux: AuxItem[] = [
        {
          label: 'Filled',
          value: `${filledCount()}/${SIZE * SIZE}`,
          tone: opts?.solved ? 'good' : 'highlight',
        },
        { label: 'Backtracks', value: String(backtracks) },
      ];
      if (opts?.candidates) {
        aux.push({ label: 'Legal', value: opts.candidates });
      }

      steps.push({
        title,
        caption,
        codeLine,
        scene: { kind: 'grid', rowLabels, colLabels, cells, aux },
      });
    };

    pushStep(
      'Load 4x4 Sudoku clues',
      'Blue squares hold fixed clues. Scan row-by-row for empty squares and obey row, column, and 2x2 box uniqueness.',
      1,
    );

    const solve = (): boolean => {
      const spot = findEmpty();
      if (!spot) return true;
      const [r, c] = spot;
      const cands = legalDigits(r, c);

      if (cands.length === 0) {
        pushStep(
          `Dead end at (r${r}, c${c})`,
          `Square (r${r}, c${c}) has 0 legal digits left under row, column, and box constraints, so rewind.`,
          9,
          { blockedCell: [r, c], candidates: 'none' },
        );
        return false;
      }

      for (const d of cands) {
        board[r][c] = d;
        pushStep(
          `Try ${d} at (r${r}, c${c})`,
          `Legal digits at (r${r}, c${c}) are [${cands.join(', ')}]. Place ${d} and recurse to the next empty square.`,
          6,
          { activeCell: [r, c], candidates: `[${cands.join(', ')}]` },
        );

        if (solve()) return true;

        board[r][c] = 0;
        backtracks += 1;
        pushStep(
          `Backtrack: erase ${d} at (r${r}, c${c})`,
          `Placing ${d} at (r${r}, c${c}) led to a contradiction downstream; clear the cell and try the next candidate.`,
          8,
          { blockedCell: [r, c], candidates: `[${cands.join(', ')}]` },
        );
      }

      return false;
    };

    const solved = solve();

    if (solved) {
      pushStep(
        `Solved in ${backtracks} backtrack${backtracks === 1 ? '' : 's'}`,
        `Every row, column, and 2x2 box holds digits 1 through 4 without repeats.`,
        3,
        { solved: true },
      );
    } else {
      pushStep(
        `No valid board (${backtracks} backtracks)`,
        `Exhausted every legal branch; the initial clues force an unavoidable constraint conflict.`,
        9,
      );
    }

    return {
      steps,
      output: {
        solved,
        board: board.map((row) => [...row]),
        backtracks,
      },
    };
  },
};
