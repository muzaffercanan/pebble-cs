import {
  AnimationStep,
  AuxItem,
  LaneBlock,
  ProblemDefinition,
} from '../../engine/types';

export interface LockOp {
  tx: number;
  action: 'R' | 'W' | 'C';
  item?: string;
}

export interface TwoPhaseLockInput {
  txCount: number;
  ops: LockOp[];
}

export interface TwoPhaseLockOutput {
  committed: number[];
  blockedOps: number;
  deadlock: boolean;
}

interface LockEntry {
  mode: 'S' | 'X';
  holders: Set<number>;
}

function hasCycle(waitFor: Map<number, Set<number>>): boolean {
  const state = new Map<number, number>(); // 1 visiting, 2 visited
  function dfs(u: number): boolean {
    state.set(u, 1);
    for (const v of waitFor.get(u) ?? []) {
      const st = state.get(v) ?? 0;
      if (st === 1) return true;
      if (st === 0 && dfs(v)) return true;
    }
    state.set(u, 2);
    return false;
  }
  for (const u of waitFor.keys()) {
    if ((state.get(u) ?? 0) === 0 && dfs(u)) return true;
  }
  return false;
}

function formatLocks(locks: Map<string, LockEntry>): string {
  const parts: string[] = [];
  for (const [item, entry] of locks.entries()) {
    if (entry.holders.size > 0) {
      const holders = Array.from(entry.holders).map((t) => `T${t}`).join(',');
      parts.push(`${entry.mode}(${item}):${holders}`);
    }
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export const twoPhaseLockingDb: ProblemDefinition<TwoPhaseLockInput, TwoPhaseLockOutput> = {
  slug: 'two-phase-locking-db',
  title: 'Database Two-Phase Locking',
  hook: 'Guarantee serializable database schedules by acquiring every lock before releasing any at commit time.',
  course: 'databases',
  difficulty: 'hard',
  stageKind: 'lane',
  intuition:
    'In Strict Two-Phase Locking, each transaction grows its lock set as it reads and writes rows, and holds every lock until it commits. Shared locks let multiple readers inspect the same row together, while an exclusive write lock forces conflicting transactions to wait. Because no transaction grabs a new lock after releasing one, schedules stay conflict-serializable, though mutual waits can still form a deadlock.',
  timeComplexity: 'O(n * T)',
  spaceComplexity: 'O(T + L)',
  pseudocode: [
    'for each incoming operation (tx, action, item):',
    '  if action is Commit: release all locks held by tx',
    '  if required lock on item is compatible: grant lock',
    '  else: block tx and add wait-for edges to holders',
    '  if wait-for graph contains a cycle: report deadlock',
    '  retry any queued operations whose lock is now free',
  ],
  presets: [
    {
      id: 'shared-then-write',
      label: 'Shared Read Then Write',
      input: {
        txCount: 2,
        ops: [
          { tx: 1, action: 'R', item: 'X' },
          { tx: 2, action: 'R', item: 'X' },
          { tx: 1, action: 'W', item: 'Y' },
          { tx: 2, action: 'W', item: 'X' },
          { tx: 1, action: 'C' },
          { tx: 2, action: 'C' },
        ],
      },
    },
    {
      id: 'write-wait',
      label: 'Exclusive Write Block',
      input: {
        txCount: 2,
        ops: [
          { tx: 1, action: 'W', item: 'X' },
          { tx: 2, action: 'R', item: 'X' },
          { tx: 1, action: 'W', item: 'Y' },
          { tx: 1, action: 'C' },
          { tx: 2, action: 'C' },
        ],
      },
    },
    {
      id: 'deadlock-cycle',
      label: 'Deadlock Wait Cycle',
      input: {
        txCount: 2,
        ops: [
          { tx: 1, action: 'W', item: 'X' },
          { tx: 2, action: 'W', item: 'Y' },
          { tx: 1, action: 'W', item: 'Y' },
          { tx: 2, action: 'W', item: 'X' },
        ],
      },
    },
  ],
  generate(input) {
    const locks = new Map<string, LockEntry>();
    const waitFor = new Map<number, Set<number>>();
    const queued: LockOp[] = [];
    const committed: number[] = [];
    const blocks: LaneBlock[] = [];
    const steps: AnimationStep[] = [];
    const maxTime = input.ops.length + 3;
    let tick = 0;
    let blockedOps = 0;
    let deadlock = false;

    const cloneBlocks = (): LaneBlock[] => blocks.map((b) => ({ ...b }));
    const makeAux = (): AuxItem[] => [
      { label: 'Active Locks', value: formatLocks(locks), tone: locks.size > 0 ? 'highlight' : 'default' },
      { label: 'Committed', value: committed.length > 0 ? committed.map((t) => `T${t}`).join(', ') : 'none', tone: committed.length > 0 ? 'good' : 'default' },
    ];

    function tryAcquire(tx: number, mode: 'S' | 'X', item: string): number[] {
      const current = locks.get(item);
      if (!current || current.holders.size === 0) {
        locks.set(item, { mode, holders: new Set([tx]) });
        return [];
      }
      if (mode === 'S' && current.mode === 'S') {
        current.holders.add(tx);
        return [];
      }
      if (current.holders.size === 1 && current.holders.has(tx)) {
        current.mode = mode === 'X' ? 'X' : current.mode;
        return [];
      }
      return Array.from(current.holders).filter((h) => h !== tx);
    }

    function releaseAll(tx: number): void {
      for (const [item, entry] of locks.entries()) {
        entry.holders.delete(tx);
        if (entry.holders.size === 0) locks.delete(item);
      }
      waitFor.delete(tx);
      for (const edges of waitFor.values()) edges.delete(tx);
    }

    steps.push({
      title: 'Start Strict 2PL Scheduler',
      caption: `Scheduling ${input.ops.length} operations across ${input.txCount} transactions. Locks are held until commit.`,
      codeLine: 1,
      scene: {
        kind: 'lane',
        minTime: 0,
        maxTime,
        unitLabel: 't',
        cursorTime: 0,
        cursorLabel: 't=0',
        blocks: [],
        aux: makeAux(),
      },
    });

    function runOp(op: LockOp, isRetry: boolean): boolean {
      const label = op.action === 'C' ? `T${op.tx} Commit` : `T${op.tx} ${op.action}(${op.item})`;
      if (op.action === 'C') {
        const waitingNow = queued.some((q) => q.tx === op.tx);
        if (waitingNow) {
          queued.push(op);
          return false;
        }
        releaseAll(op.tx);
        committed.push(op.tx);
        blocks.push({ id: `b-${tick}-${op.tx}`, label, start: tick, end: tick + 1, row: op.tx - 1, state: 'picked' });
        tick += 1;
        steps.push({
          title: `T${op.tx} Commits & Releases Locks`,
          caption: `Shrinking phase for T${op.tx}: commit succeeds and all locks held by T${op.tx} are released.`,
          codeLine: 2,
          scene: {
            kind: 'lane',
            minTime: 0,
            maxTime,
            unitLabel: 't',
            cursorTime: tick,
            cursorLabel: `t=${tick}`,
            blocks: cloneBlocks(),
            aux: makeAux(),
          },
        });
        return true;
      }

      const mode = op.action === 'R' ? 'S' : 'X';
      const conflicts = tryAcquire(op.tx, mode, op.item!);
      if (conflicts.length === 0) {
        waitFor.delete(op.tx);
        blocks.push({ id: `b-${tick}-${op.tx}`, label: `${label} [${mode}]`, start: tick, end: tick + 1, row: op.tx - 1, state: 'active' });
        tick += 1;
        steps.push({
          title: `${isRetry ? 'Unblocked: ' : ''}Grant ${mode}(${op.item}) to T${op.tx}`,
          caption: `${label} acquires ${mode}(${op.item}) in its growing phase with no conflict.`,
          codeLine: isRetry ? 6 : 3,
          scene: {
            kind: 'lane',
            minTime: 0,
            maxTime,
            unitLabel: 't',
            cursorTime: tick,
            cursorLabel: `t=${tick}`,
            blocks: cloneBlocks(),
            aux: makeAux(),
          },
        });
        return true;
      }

      blockedOps += 1;
      const edges = waitFor.get(op.tx) ?? new Set<number>();
      for (const holder of conflicts) edges.add(holder);
      waitFor.set(op.tx, edges);
      queued.push(op);

      blocks.push({ id: `b-${tick}-${op.tx}`, label: `${label} wait`, start: tick, end: tick + 1, row: op.tx - 1, state: 'conflict' });
      tick += 1;
      const cycle = hasCycle(waitFor);
      if (cycle) deadlock = true;

      steps.push({
        title: cycle ? `Deadlock Detected on T${op.tx}!` : `Block T${op.tx} on ${op.item}`,
        caption: cycle
          ? `T${op.tx} waits for ${conflicts.map((c) => `T${c}`).join(', ')}, closing a cycle in the wait-for graph. Deadlock halts the schedule.`
          : `${label} conflicts with lock held by ${conflicts.map((c) => `T${c}`).join(', ')}. T${op.tx} queues until commit.`,
        codeLine: cycle ? 5 : 4,
        scene: {
          kind: 'lane',
          minTime: 0,
          maxTime,
          unitLabel: 't',
          cursorTime: tick,
          cursorLabel: `t=${tick}`,
          blocks: cloneBlocks(),
          aux: [
            ...makeAux(),
            ...(cycle ? [{ label: 'Status', value: 'DEADLOCK', tone: 'highlight' as const }] : []),
          ],
        },
      });
      return false;
    }

    for (const op of input.ops) {
      if (deadlock) break;
      const ok = runOp(op, false);
      if (ok && op.action === 'C' && queued.length > 0) {
        const pending = queued.splice(0, queued.length);
        for (const qop of pending) {
          if (deadlock) break;
          runOp(qop, true);
        }
      }
    }

    steps.push({
      title: deadlock ? 'Schedule Halted by Deadlock' : 'Serializable Schedule Complete',
      caption: deadlock
        ? `Deadlock detected after ${blockedOps} blocked operation(s). A victim transaction must abort to break the cycle.`
        : `All transactions committed cleanly (${committed.map((t) => `T${t}`).join(', ')}) with ${blockedOps} wait event(s).`,
      codeLine: deadlock ? 5 : 6,
      scene: {
        kind: 'lane',
        minTime: 0,
        maxTime,
        unitLabel: 't',
        cursorTime: tick,
        cursorLabel: `t=${tick}`,
        blocks: cloneBlocks(),
        aux: [
          { label: 'Outcome', value: deadlock ? 'Deadlock' : 'Serializable', tone: deadlock ? 'highlight' : 'good' },
          { label: 'Blocked Ops', value: String(blockedOps) },
        ],
      },
    });

    return {
      steps,
      output: { committed, blockedOps, deadlock },
    };
  },
};
