import type { AnimationStep, AuxItem, GridCellState, ProblemDefinition } from '../../engine/types';

interface NQueensInput {
  n: number;
}

interface NQueensOutput {
  solved: boolean;
  cols: number[];
  backtracks: number;
}

export const nQueensBacktrack: ProblemDefinition<NQueensInput, NQueensOutput> = {
  slug: 'n-queens-backtrack',
  title: 'N-Queens Backtracking Board',
  hook: 'Place queens row by row, pruning attacked columns and diagonals and rewinding whenever a row has no safe square.',
  course: 'algorithms-dsa',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'Because two queens cannot share a row, every row gets at most one queen. Place a queen in the first safe column of the current row, then recurse to the next row. If a row has every square under attack, lift the previous queen and shift it right instead of wasting work on doomed boards.',
  timeComplexity: 'O(N!)',
  spaceComplexity: 'O(N)',
  pseudocode: [
    'function solve(row):',
    '  if row == N: return true',
    '  for col from 0 to N - 1:',
    '    if isSafe(row, col):',
    '      place queen at (row, col)',
    '      if solve(row + 1): return true',
    '      remove queen at (row, col)  // backtrack',
    '  return false',
  ],
  presets: [
    { id: 'n4-classic', label: '4-Queens (Backtracks)', input: { n: 4 } },
    { id: 'n5-board', label: '5-Queens Board', input: { n: 5 } },
    { id: 'n3-impossible', label: '3-Queens (No Solution)', input: { n: 3 } },
  ],
  generate(input) {
    const { n } = input;
    const rowLabels = Array.from({ length: n }, (_, r) => `R${r}`);
    const colLabels = Array.from({ length: n }, (_, c) => `C${c}`);
    const cols: number[] = [];
    const steps: AnimationStep[] = [];
    let backtracks = 0;

    const isSafe = (row: number, col: number): boolean => {
      for (let r = 0; r < cols.length; r++) {
        const c = cols[r];
        if (c === col || Math.abs(r - row) === Math.abs(c - col)) return false;
      }
      return true;
    };

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      opts?: {
        activeCell?: [number, number];
        blockedRow?: number;
        removedCell?: [number, number];
        solved?: boolean;
      },
    ) => {
      const cells = Array.from({ length: n }, (_, r) =>
        Array.from({ length: n }, (_, c) => {
          let value = '';
          let state: GridCellState = 'idle';

          if (r < cols.length && cols[r] === c) {
            value = 'Q';
            if (opts?.solved) state = 'done';
            else if (opts?.activeCell && opts.activeCell[0] === r && opts.activeCell[1] === c) {
              state = 'active';
            } else if (opts?.blockedRow !== undefined) {
              state = 'parent';
            } else {
              state = 'done';
            }
          } else if (opts?.removedCell && opts.removedCell[0] === r && opts.removedCell[1] === c) {
            value = '×';
            state = 'blocked';
          } else if (opts?.blockedRow === r) {
            value = '×';
            state = 'blocked';
          }

          return { value, state };
        }),
      );

      const aux: AuxItem[] = [
        { label: 'Placed', value: `${cols.length}/${n}`, tone: opts?.solved ? 'good' : 'highlight' },
        { label: 'Backtracks', value: String(backtracks) },
      ];

      steps.push({
        title,
        caption,
        codeLine,
        scene: { kind: 'grid', rowLabels, colLabels, cells, aux },
      });
    };

    pushStep(
      `Empty ${n}×${n} board`,
      `Start at row 0 and search for ${n} non-attacking queen placements.`,
      1,
    );

    const solve = (row: number): boolean => {
      if (row === n) return true;
      let triedAny = false;

      for (let col = 0; col < n; col++) {
        if (!isSafe(row, col)) continue;
        triedAny = true;
        cols.push(col);
        pushStep(
          `Place queen at (R${row}, C${col})`,
          `Square (R${row}, C${col}) is clear of all prior queens; place Q and advance to row ${row + 1}.`,
          5,
          { activeCell: [row, col] },
        );

        if (solve(row + 1)) return true;

        cols.pop();
        backtracks++;
        pushStep(
          `Backtrack from (R${row}, C${col})`,
          `No valid completion below (R${row}, C${col}); lift the queen and try the next column in row ${row}.`,
          7,
          { removedCell: [row, col] },
        );
      }

      if (!triedAny) {
        pushStep(
          `Dead end at row ${row}`,
          `Every square in row ${row} is attacked by an earlier queen; return false to backtrack.`,
          8,
          { blockedRow: row },
        );
      }
      return false;
    };

    const solved = solve(0);

    if (solved) {
      pushStep(
        `${n}-Queens solved`,
        `Placed all ${n} queens safely at columns [${cols.join(', ')}] after ${backtracks} backtrack(s).`,
        2,
        { solved: true },
      );
    } else {
      pushStep(
        `No solution for N=${n}`,
        `Exhausted every branch in ${backtracks} backtrack(s); no valid ${n}-queens board exists.`,
        8,
      );
    }

    return { steps, output: { solved, cols: [...cols], backtracks } };
  },
};
