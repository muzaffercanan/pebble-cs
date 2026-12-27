import type { AnimationStep, AuxItem, GraphNodeState, ProblemDefinition, TreeNodeView } from '../../engine/types';

export type FenwickOp =
  | { type: 'prefix'; index: number }
  | { type: 'range'; l: number; r: number }
  | { type: 'add'; index: number; delta: number };

export interface FenwickInput { values: number[]; ops: FenwickOp[]; }

export interface FenwickOutput { queryResults: number[]; finalBit: number[]; finalValues: number[]; totalSum: number; }

const PSEUDOCODE = [
  'build(A): bit[i] = sum(A[i - lsb(i) + 1 .. i])',
  'prefix(i):  // climb parent i - (i & -i) to 0',
  '  sum = 0',
  '  while i > 0: sum += bit[i]; i -= i & -i',
  'add(i, delta):  // carry lowest set bit forward',
  '  while i <= n: bit[i] += delta; i += i & -i',
  'range(l, r): return prefix(r) - prefix(l - 1)',
];

function popcount(x: number): number {
  let count = 0;
  for (let v = x; v > 0; v &= v - 1) count += 1;
  return count;
}

function buildBit(values: number[]): number[] {
  const n = values.length;
  const bit = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    bit[i] += values[i - 1];
    const parent = i + (i & -i);
    if (parent <= n) bit[parent] += bit[i];
  }
  return bit;
}

function renderFenwickTree(n: number, displayValues: number[], states: Map<number, GraphNodeState>): TreeNodeView[] {
  const nodes: TreeNodeView[] = [
    { id: '0', label: '0', x: 280, y: 44, badge: 'root', state: states.get(0) ?? 'unvisited' },
  ];
  for (let i = 1; i <= n; i++) {
    const lsb = i & -i;
    const left = i - lsb + 1;
    nodes.push({
      id: String(i),
      label: String(displayValues[i]),
      x: n === 1 ? 280 : Math.round(44 + ((i - 1) / (n - 1)) * 472),
      y: 44 + popcount(i) * 68,
      parentId: String(i - lsb),
      badge: left === i ? `${i}[${i}]` : `${i}[${left}-${i}]`,
      state: states.get(i) ?? 'unvisited',
    });
  }
  return nodes;
}

export const fenwickBitTree: ProblemDefinition<FenwickInput, FenwickOutput> = {
  slug: 'fenwick-bit-tree',
  title: 'Fenwick Tree (BIT) Prefix Sum',
  hook: 'Store power-of-two block sums in one 1-indexed array so prefix queries and point adds run in O(log n) bit hops.',
  course: 'algorithms-dsa',
  difficulty: 'hard',
  stageKind: 'tree',
  intuition:
    'A Segment Tree spends 2n to 4n slots caching every midpoint split, even when prefix sums are enough. A Fenwick Tree assigns each 1-indexed node i the trailing block of length lsb(i) = i & -i. Queries strip the lowest set bit (i -= i & -i) to climb straight up to root 0 without double-counting, while point updates add lsb(i) to carry into every enclosing block.',
  timeComplexity: 'O(log n) per op',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'prefix-update-range',
      label: 'Prefix, Update & Range (8 elems)',
      input: { values: [3, 2, 4, 5, 1, 1, 5, 3], ops: [{ type: 'prefix', index: 7 }, { type: 'add', index: 3, delta: 4 }, { type: 'range', l: 3, r: 7 }] },
    },
    {
      id: 'carry-cascade-7',
      label: 'LSB Carry Cascade (7 elems)',
      input: { values: [1, 4, 2, 7, 3, 2, 6], ops: [{ type: 'add', index: 1, delta: 5 }, { type: 'prefix', index: 6 }, { type: 'range', l: 2, r: 5 }] },
    },
    {
      id: 'power-two-hit-6',
      label: 'Single-Jump Power of 2 (6 elems)',
      input: { values: [4, 1, 3, 2, 6, 5], ops: [{ type: 'prefix', index: 4 }, { type: 'add', index: 5, delta: -2 }, { type: 'prefix', index: 6 }] },
    },
  ],
  generate(input) {
    const arr = [...input.values];
    const n = arr.length;
    const bit = buildBit(arr);
    const steps: AnimationStep[] = [];
    const queryResults: number[] = [];

    const pushStep = (title: string, caption: string, codeLine: number, states: Map<number, GraphNodeState>, aux: AuxItem[], displayValues: number[] = bit) => {
      steps.push({ title, caption, codeLine, scene: { kind: 'tree', nodes: renderFenwickTree(n, displayValues, states), aux } });
    };

    const rawValues = [0, ...arr];
    const initStates = new Map<number, GraphNodeState>();
    for (let i = 1; i <= n; i++) initStates.set(i, 'frontier');
    pushStep(
      'Arrange Input Array by Index',
      `Place raw 1-indexed values [${arr.join(', ')}] into slots 1..${n}. Badges show i[left-right], the range each BIT node will cover.`,
      1, initStates, [{ label: 'Array', value: arr.join(', ') }, { label: 'Phase', value: 'Raw Values' }], rawValues,
    );

    const buildStates = new Map<number, GraphNodeState>();
    for (let i = 1; i <= n; i++) {
      if ((i & -i) > 1) buildStates.set(i, 'settled');
    }
    pushStep(
      'Build BIT Partial Sums in O(n)',
      `Propagate each node's value once to i + lsb(i) so every node i caches sum(A[i - lsb(i) + 1 .. i]).`,
      1, buildStates, [{ label: 'BIT[1..n]', value: bit.slice(1).join(', '), tone: 'good' }, { label: 'Phase', value: 'Built' }],
    );

    const runPrefix = (targetIdx: number, tag: string): number => {
      if (targetIdx <= 0) return 0;
      let cur = targetIdx;
      let sum = 0;
      const visited = new Map<number, GraphNodeState>();

      while (cur > 0) {
        const lsb = cur & -cur;
        const next = cur - lsb;
        sum += bit[cur];
        visited.set(cur, 'current');
        pushStep(
          `${tag}Add BIT[${cur}] = ${bit[cur]} (Sum = ${sum})`,
          `At index ${cur}, lsb(${cur}) = ${lsb}. Add BIT[${cur}] = ${bit[cur]} to running sum (${sum}), then strip lsb to jump to ${next}.`,
          4, new Map(visited),
          [{ label: 'Target', value: `prefix(${targetIdx})` }, { label: 'lsb(i)', value: String(lsb), tone: 'highlight' }, { label: 'Sum', value: String(sum), tone: 'good' }],
        );
        visited.set(cur, 'settled');
        cur = next;
      }

      visited.set(0, 'path');
      pushStep(
        `${tag}Reached Root 0: prefix(${targetIdx}) = ${sum}`,
        `Stopped at virtual root 0 after summing disjoint power-of-two blocks covering [1..${targetIdx}] = ${sum}.`,
        4, new Map(visited),
        [{ label: 'Query', value: `prefix(${targetIdx})`, tone: 'good' }, { label: 'Answer', value: String(sum), tone: 'good' }],
      );
      return sum;
    };

    for (const op of input.ops) {
      if (op.type === 'prefix') {
        queryResults.push(runPrefix(op.index, ''));
      } else if (op.type === 'range') {
        const sumR = runPrefix(op.r, `R[${op.l}..${op.r}]: `);
        const sumL = op.l > 1 ? runPrefix(op.l - 1, `L[${op.l}..${op.r}]: `) : 0;
        const ans = sumR - sumL;
        queryResults.push(ans);
        pushStep(
          `Range [${op.l}..${op.r}] = ${sumR} - ${sumL} = ${ans}`,
          `Subtract prefix(${op.l - 1}) = ${sumL} from prefix(${op.r}) = ${sumR} so only indices [${op.l}..${op.r}] remain.`,
          7, new Map([[0, 'settled']]),
          [{ label: 'Range', value: `[${op.l}..${op.r}]`, tone: 'good' }, { label: 'Calc', value: `${sumR} - ${sumL}` }, { label: 'Answer', value: String(ans), tone: 'good' }],
        );
      } else {
        const deltaStr = op.delta >= 0 ? `+${op.delta}` : String(op.delta);
        arr[op.index - 1] += op.delta;
        let cur = op.index;
        const touched = new Map<number, GraphNodeState>();

        while (cur <= n) {
          const lsb = cur & -cur;
          const next = cur + lsb;
          const oldVal = bit[cur];
          bit[cur] += op.delta;
          touched.set(cur, 'current');
          pushStep(
            `Update BIT[${cur}]: ${oldVal} → ${bit[cur]}`,
            `Index ${cur} covers [${cur - lsb + 1}..${cur}], which contains ${op.index}. Apply ${deltaStr} and carry lsb(${cur}) = ${lsb} forward to ${next <= n ? next : 'done (> n)'}.`,
            6, new Map(touched),
            [{ label: 'Add', value: `A[${op.index}] ${deltaStr}`, tone: 'highlight' }, { label: 'lsb(i)', value: String(lsb), tone: 'highlight' }, { label: `BIT[${cur}]`, value: String(bit[cur]), tone: 'good' }],
          );
          touched.set(cur, 'settled');
          cur = next;
        }
      }
    }

    const totalSum = arr.reduce((acc, v) => acc + v, 0);
    const doneStates = new Map<number, GraphNodeState>([[0, 'path']]);
    for (let i = 1; i <= n; i++) doneStates.set(i, 'settled');
    pushStep(
      `Fenwick Workload Complete (Total = ${totalSum})`,
      `Finished ${input.ops.length} operations; query results are [${queryResults.join(', ')}] on array [${arr.join(', ')}].`,
      1, doneStates,
      [{ label: 'Queries', value: queryResults.join(', '), tone: 'good' }, { label: 'Total Sum', value: String(totalSum), tone: 'good' }],
    );

    return { steps, output: { queryResults, finalBit: [...bit], finalValues: arr, totalSum } };
  },
};
