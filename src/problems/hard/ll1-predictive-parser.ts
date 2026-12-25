import type { AnimationStep, AuxItem, GridCellState, ProblemDefinition } from '../../engine/types';

export interface Ll1Rule { lhs: string; rhs: string[]; }
export interface Ll1Input { startSymbol: string; nonTerminals: string[]; terminals: string[]; rules: Ll1Rule[]; tokens: string[]; }
export interface Ll1Output { isLl1: boolean; accepted: boolean; conflicts: string[]; derivations: string[]; errorAt: string | null; }

const PSEUDOCODE = [
  'compute FIRST(X) and FOLLOW(A) fixed points',
  'for each rule A -> alpha:',
  '  for a in FIRST(alpha): M[A, a].add(A -> alpha)',
  '  if nullable(alpha): for b in FOLLOW(A): M[A, b].add(A -> alpha)',
  'if any |M[A, a]| > 1: abort (LL(1) conflict)',
  'stack = [start, $]; while stack not empty:',
  '  if top == lookahead: pop & advance; else expand M[top, lookahead]',
  'accept when both stack and input reach $',
];

const r = (lhs: string, rhs: string[]): Ll1Rule => ({ lhs, rhs });
const rhsText = (rhs: string[]): string => (rhs.length === 0 ? 'ε' : rhs.join(''));

function computeSets(nonTerminals: string[], startSymbol: string, rules: Ll1Rule[]) {
  const ntSet = new Set(nonTerminals);
  const nullable = new Set<string>();
  const first = new Map<string, Set<string>>(nonTerminals.map((nt) => [nt, new Set()]));
  const follow = new Map<string, Set<string>>(nonTerminals.map((nt) => [nt, new Set()]));
  follow.get(startSymbol)?.add('$');

  const seqNullable = (seq: string[]) => seq.every((s) => ntSet.has(s) && nullable.has(s));
  const seqFirst = (seq: string[]): Set<string> => {
    const out = new Set<string>();
    for (const s of seq) {
      if (!ntSet.has(s)) { out.add(s); break; }
      for (const t of first.get(s)!) out.add(t);
      if (!nullable.has(s)) break;
    }
    return out;
  };

  let changed = true;
  while (changed) {
    changed = false;
    for (const rule of rules) {
      if (seqNullable(rule.rhs) && !nullable.has(rule.lhs)) { nullable.add(rule.lhs); changed = true; }
      for (const t of seqFirst(rule.rhs)) {
        const set = first.get(rule.lhs)!;
        if (!set.has(t)) { set.add(t); changed = true; }
      }
    }
  }

  changed = true;
  while (changed) {
    changed = false;
    for (const rule of rules) {
      for (let i = 0; i < rule.rhs.length; i++) {
        const sym = rule.rhs[i];
        if (!ntSet.has(sym)) continue;
        const beta = rule.rhs.slice(i + 1);
        const fSet = follow.get(sym)!;
        for (const t of seqFirst(beta)) { if (!fSet.has(t)) { fSet.add(t); changed = true; } }
        if (seqNullable(beta)) {
          for (const t of follow.get(rule.lhs)!) { if (!fSet.has(t)) { fSet.add(t); changed = true; } }
        }
      }
    }
  }
  return { first, follow, seqNullable, seqFirst };
}

export const ll1PredictiveParser: ProblemDefinition<Ll1Input, Ll1Output> = {
  slug: 'll1-predictive-parser',
  title: 'LL(1) Predictive Parse Table',
  hook: 'Fill an LL(1) lookup table from FIRST and FOLLOW sets, then drive a deterministic top-down parse with zero backtracking.',
  course: 'theory',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'An LL(1) parser peeks one token ahead to pick the unique rule that expands the top non-terminal on its stack. Place each rule A -> alpha in the columns of FIRST(alpha); if alpha can vanish to epsilon, also place it under FOLLOW(A) so A steps aside cleanly when an outer delimiter arrives. Whenever every cell holds at most one rule, parsing finishes in a single linear pass.',
  timeComplexity: 'O(n) parse',
  spaceComplexity: 'O(|V| * |T| + n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'expr-accept',
      label: 'Arithmetic Expr: id + id * id',
      input: {
        startSymbol: 'E',
        nonTerminals: ['E', "E'", 'T', "T'", 'F'],
        terminals: ['id', '+', '*', '(', ')'],
        rules: [
          r('E', ['T', "E'"]), r("E'", ['+', 'T', "E'"]), r("E'", []),
          r('T', ['F', "T'"]), r("T'", ['*', 'F', "T'"]), r("T'", []),
          r('F', ['(', 'E', ')']), r('F', ['id']),
        ],
        tokens: ['id', '+', 'id', '*', 'id'],
      },
    },
    {
      id: 'follow-nullable-reject',
      label: 'Syntax Error: a b a',
      input: {
        startSymbol: 'S',
        nonTerminals: ['S', 'A', 'B'],
        terminals: ['a', 'b', 'c'],
        rules: [r('S', ['A', 'B']), r('A', ['a', 'A']), r('A', []), r('B', ['b', 'B']), r('B', ['c'])],
        tokens: ['a', 'b', 'a'],
      },
    },
    {
      id: 'dangling-else-conflict',
      label: 'Dangling-Else LL(1) Conflict',
      input: {
        startSymbol: 'S',
        nonTerminals: ['S', "S'", 'E'],
        terminals: ['i', 't', 'e', 'a', 'b'],
        rules: [r('S', ['i', 'E', 't', 'S', "S'"]), r('S', ['a']), r("S'", ['e', 'S']), r("S'", []), r('E', ['b'])],
        tokens: ['i', 'b', 't', 'a', 'e', 'a'],
      },
    },
  ],
  generate(input) {
    const cols = [...input.terminals, '$'];
    const rowIdx = new Map(input.nonTerminals.map((nt, idx) => [nt, idx]));
    const colIdx = new Map(cols.map((t, idx) => [t, idx]));
    const table: string[][][] = Array.from({ length: input.nonTerminals.length }, () =>
      Array.from({ length: cols.length }, () => []),
    );
    const { follow, seqNullable, seqFirst } = computeSets(input.nonTerminals, input.startSymbol, input.rules);
    const steps: AnimationStep[] = [];
    const conflicts = new Set<string>();
    const derivations: string[] = [];

    const emit = (
      title: string,
      caption: string,
      codeLine: number,
      tableBuilt: boolean,
      active: Set<string>,
      consulted: Set<string>,
      blocked: Set<string>,
      aux: AuxItem[],
    ) => {
      const cells = table.map((row, ri) =>
        row.map((entries, ci) => {
          const key = `${ri},${ci}`;
          let state: GridCellState = 'idle';
          if (entries.length > 1 || blocked.has(key)) state = 'blocked';
          else if (active.has(key)) state = 'active';
          else if (consulted.has(key)) state = 'parent';
          else if (entries.length === 1) state = 'done';
          const value = entries.length === 0 ? (tableBuilt ? '—' : '·') : entries.map((e) => `→${e}`).join('|');
          return { value, state };
        }),
      );
      steps.push({ title, caption, codeLine, scene: { kind: 'grid', rowLabels: input.nonTerminals, colLabels: cols, cells, aux } });
    };

    emit(
      'Compute FIRST and FOLLOW Sets',
      `Fixed-point analysis finished for ${input.nonTerminals.length} non-terminals. Now fill table M[NonTerminal, Terminal] rule by rule.`,
      1, false, new Set(), new Set(), new Set(),
      [{ label: 'Start', value: input.startSymbol }, { label: 'Input', value: `${input.tokens.join(' ')} $` }],
    );

    for (const rule of input.rules) {
      const ri = rowIdx.get(rule.lhs)!;
      const text = rhsText(rule.rhs);
      const firstSet = seqFirst(rule.rhs);
      const nullable = seqNullable(rule.rhs);
      const targets = new Set<string>(firstSet);
      if (nullable) for (const b of follow.get(rule.lhs)!) targets.add(b);

      const touched = new Set<string>();
      const hitBlocked = new Set<string>();
      const colNames: string[] = [];
      for (const term of targets) {
        const ci = colIdx.get(term);
        if (ci === undefined) continue;
        table[ri][ci].push(text);
        const key = `${ri},${ci}`;
        touched.add(key);
        colNames.push(term);
        if (table[ri][ci].length > 1) {
          conflicts.add(`M[${rule.lhs}, ${term}]`);
          hitBlocked.add(key);
        }
      }

      const why = nullable
        ? `RHS ${text} can vanish to ε, so place ${rule.lhs} -> ${text} under FOLLOW(${rule.lhs}) = {${colNames.join(', ')}}.`
        : `FIRST(${text}) = {${colNames.join(', ')}}, so place ${rule.lhs} -> ${text} in column${colNames.length === 1 ? '' : 's'} ${colNames.join(', ')}.`;
      emit(
        hitBlocked.size > 0 ? `Conflict Adding ${rule.lhs} -> ${text}` : `Place ${rule.lhs} -> ${text}`,
        hitBlocked.size > 0 ? `${why} Cell already holds another rule—ambiguous choice for a 1-token lookahead!` : why,
        nullable ? 4 : 3, false, touched, new Set(), hitBlocked,
        [
          { label: 'Rule', value: `${rule.lhs} -> ${text}`, tone: 'highlight' },
          { label: 'Columns', value: colNames.join(', ') || 'none' },
          { label: 'Conflicts', value: String(conflicts.size), tone: conflicts.size > 0 ? 'highlight' : 'default' },
        ],
      );
    }

    if (conflicts.size > 0) {
      const conflictList = [...conflicts];
      emit(
        'Abort: Grammar Is Not LL(1)',
        `Table build found ${conflictList.length} collision (${conflictList.join(', ')}). A 1-token parser cannot pick deterministically without factoring or rewriting.`,
        5, true, new Set(), new Set(), new Set(),
        [{ label: 'Conflict', value: conflictList.join(', '), tone: 'highlight' }, { label: 'Status', value: 'Not LL(1)', tone: 'highlight' }],
      );
      return { steps, output: { isLl1: false, accepted: false, conflicts: conflictList, derivations, errorAt: null } };
    }

    emit(
      'LL(1) Table Verified',
      `Every cell holds at most one rule, so mark empty slots as syntax errors (—) and begin parsing "${input.tokens.join(' ')} $".`,
      6, true, new Set(), new Set(), new Set(),
      [{ label: 'Stack', value: `${input.startSymbol} $`, tone: 'highlight' }, { label: 'Remaining', value: `${input.tokens.join(' ')} $` }],
    );

    const stack = [input.startSymbol, '$'];
    const stream = [...input.tokens, '$'];
    let pos = 0;
    const consulted = new Set<string>();

    while (stack.length > 0) {
      const top = stack[0];
      const lookahead = stream[pos];
      const remStr = stream.slice(pos).join(' ');

      if (top === '$' && lookahead === '$') {
        emit(
          'Input Accepted',
          `Stack and input both reached '$' after ${derivations.length} deterministic rule expansions with zero backtracking.`,
          8, true, new Set(), consulted, new Set(),
          [{ label: 'Stack', value: '$' }, { label: 'Remaining', value: '$' }, { label: 'Status', value: 'Accepted', tone: 'good' }],
        );
        return { steps, output: { isLl1: true, accepted: true, conflicts: [], derivations, errorAt: null } };
      }

      if (!rowIdx.has(top)) {
        if (top === lookahead) {
          stack.shift();
          pos += 1;
          emit(
            `Match Terminal '${lookahead}'`,
            `Stack top '${top}' matches lookahead '${lookahead}'; pop both and advance to '${stream[pos]}'.`,
            7, true, new Set(), consulted, new Set(),
            [{ label: 'Stack', value: stack.join(' ') }, { label: 'Remaining', value: stream.slice(pos).join(' ') }, { label: 'Action', value: `match ${lookahead}`, tone: 'good' }],
          );
          continue;
        }
        const errorAt = `terminal '${top}' != '${lookahead}'`;
        emit(
          `Syntax Error at '${lookahead}'`,
          `Expected terminal '${top}' on top of stack, but lookahead is '${lookahead}'.`,
          7, true, new Set(), consulted, new Set(),
          [{ label: 'Stack', value: stack.join(' '), tone: 'highlight' }, { label: 'Remaining', value: remStr }, { label: 'Status', value: 'Rejected', tone: 'highlight' }],
        );
        return { steps, output: { isLl1: true, accepted: false, conflicts: [], derivations, errorAt } };
      }

      const ri = rowIdx.get(top)!;
      const ci = colIdx.get(lookahead);
      const cellEntries = ci !== undefined ? table[ri][ci] : [];
      if (ci === undefined || cellEntries.length === 0) {
        const errorAt = `M[${top}, ${lookahead}]`;
        emit(
          `Syntax Error: Empty ${errorAt}`,
          `Non-terminal ${top} on lookahead '${lookahead}' hits an empty error slot (—), so no valid derivation exists.`,
          7, true, new Set(), consulted, ci !== undefined ? new Set([`${ri},${ci}`]) : new Set(),
          [{ label: 'Stack', value: stack.join(' '), tone: 'highlight' }, { label: 'Remaining', value: remStr }, { label: 'Status', value: `Error ${errorAt}`, tone: 'highlight' }],
        );
        return { steps, output: { isLl1: true, accepted: false, conflicts: [], derivations, errorAt } };
      }

      const chosenRule = input.rules.find((rule) => rule.lhs === top && rhsText(rule.rhs) === cellEntries[0])!;
      const text = cellEntries[0];
      const cellKey = `${ri},${ci}`;
      stack.shift();
      for (let k = chosenRule.rhs.length - 1; k >= 0; k--) stack.unshift(chosenRule.rhs[k]);
      derivations.push(`${top}->${text}`);
      emit(
        `Expand ${top} -> ${text} on '${lookahead}'`,
        chosenRule.rhs.length === 0
          ? `Lookup M[${top}, ${lookahead}] yields ε, so pop ${top} without pushing symbols.`
          : `Lookup M[${top}, ${lookahead}] gives ${top} -> ${text}; replace ${top} with [${chosenRule.rhs.join(' ')}] so leftmost symbol stays on top.`,
        7, true, new Set([cellKey]), consulted, new Set(),
        [{ label: 'Stack', value: stack.join(' '), tone: 'highlight' }, { label: 'Remaining', value: remStr }, { label: 'Action', value: `${top} -> ${text}` }],
      );
      consulted.add(cellKey);
    }

    return { steps, output: { isLl1: true, accepted: false, conflicts: [], derivations, errorAt: 'unexpected end' } };
  },
};
