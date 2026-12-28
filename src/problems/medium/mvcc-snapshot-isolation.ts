import type { AnimationStep, AuxItem, LaneBlock, ProblemDefinition } from '../../engine/types';

export interface MvccOp {
  tx: number;
  action: 'BEGIN' | 'READ' | 'WRITE' | 'COMMIT';
  row?: string;
  value?: number;
}

export interface MvccInput {
  initialRows: Record<string, number>;
  ops: MvccOp[];
}

export interface MvccReadRecord {
  tx: number;
  row: string;
  value: number;
  version: string;
}

export interface MvccOutput {
  committed: number[];
  aborted: number[];
  reads: MvccReadRecord[];
  finalRows: Record<string, number>;
}

interface RowVersion {
  id: string;
  value: number;
  writerTx: number;
  commitTs: number | null;
  aborted: boolean;
}

interface TxInfo {
  startTs: number;
  commitTs: number | null;
  status: 'active' | 'committed' | 'aborted';
  writeSet: Set<string>;
}

const PSEUDOCODE = [
  'BEGIN Ti: startTs = ++clock',
  'READ(Ti, X): pick latest version v of X where',
  '  v.writer == Ti or v.commitTs < Ti.startTs',
  'WRITE(Ti, X, val): append uncommitted version by Ti',
  'COMMIT(Ti): if any writer committed on writeSet after Ti.startTs:',
  '  ABORT Ti (first-committer-wins); else stamp commitTs',
];

export const mvccSnapshotIsolation: ProblemDefinition<MvccInput, MvccOutput> = {
  slug: 'mvcc-snapshot-isolation',
  title: 'Database MVCC Snapshot Isolation',
  hook: 'Let readers read a frozen past snapshot with zero locks while first-committer-wins guards concurrent writes.',
  course: 'databases',
  difficulty: 'medium',
  stageKind: 'lane',
  intuition:
    'Multi-Version Concurrency Control keeps old row versions instead of overwriting them in place. Each transaction reads from its start timestamp snapshot, so an active reader never waits on a writer and never sees uncommitted or later commits. When two overlapping transactions write the same row, the first to commit wins and the second aborts to prevent lost updates—though disjoint writes still slip past as write skew.',
  timeComplexity: 'O(N * V) version chain scan',
  spaceComplexity: 'O(N) row versions',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'non-blocking-read',
      label: 'Snapshot Read Ignores Later Commit',
      input: {
        initialRows: { X: 10 },
        ops: [
          { tx: 1, action: 'BEGIN' },
          { tx: 2, action: 'BEGIN' },
          { tx: 2, action: 'WRITE', row: 'X', value: 20 },
          { tx: 1, action: 'READ', row: 'X' },
          { tx: 2, action: 'COMMIT' },
          { tx: 1, action: 'READ', row: 'X' },
          { tx: 1, action: 'COMMIT' },
        ],
      },
    },
    {
      id: 'first-committer-wins',
      label: 'Write-Write Conflict (First-Committer-Wins)',
      input: {
        initialRows: { X: 10 },
        ops: [
          { tx: 1, action: 'BEGIN' },
          { tx: 2, action: 'BEGIN' },
          { tx: 1, action: 'WRITE', row: 'X', value: 20 },
          { tx: 2, action: 'WRITE', row: 'X', value: 30 },
          { tx: 1, action: 'COMMIT' },
          { tx: 2, action: 'COMMIT' },
        ],
      },
    },
    {
      id: 'write-skew-disjoint',
      label: 'Disjoint Writes & Write Skew',
      input: {
        initialRows: { X: 100, Y: 100 },
        ops: [
          { tx: 1, action: 'BEGIN' },
          { tx: 2, action: 'BEGIN' },
          { tx: 1, action: 'READ', row: 'Y' },
          { tx: 2, action: 'READ', row: 'X' },
          { tx: 1, action: 'WRITE', row: 'X', value: 0 },
          { tx: 2, action: 'WRITE', row: 'Y', value: 0 },
          { tx: 1, action: 'COMMIT' },
          { tx: 2, action: 'COMMIT' },
        ],
      },
    },
  ],
  generate(input) {
    const versions = new Map<string, RowVersion[]>();
    for (const [row, value] of Object.entries(input.initialRows)) {
      versions.set(row, [{ id: 'v0', value, writerTx: 0, commitTs: 0, aborted: false }]);
    }

    const txs = new Map<number, TxInfo>();
    const committed: number[] = [];
    const aborted: number[] = [];
    const reads: MvccReadRecord[] = [];
    const blocks: LaneBlock[] = [];
    const steps: AnimationStep[] = [];
    const maxTime = input.ops.length;
    let tick = 0;

    const formatChains = (): string =>
      [...versions.entries()]
        .map(([row, list]) => {
          const live = list.filter((v) => !v.aborted);
          return `${row}:[${live.map((v) => `${v.value}@${v.commitTs ?? `T${v.writerTx}?`}`).join('→')}]`;
        })
        .join(' ');

    const formatSnapshots = (): string =>
      txs.size === 0
        ? 'none'
        : [...txs.entries()]
            .map(([id, info]) => `T${id}@${info.startTs}(${info.status === 'active' ? 'run' : info.status === 'committed' ? `cmt:${info.commitTs}` : 'abt'})`)
            .join(' ');

    const pushStep = (title: string, caption: string, codeLine: number, cursorLabel: string, extraAux: AuxItem[] = []) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'lane',
          minTime: 0,
          maxTime,
          unitLabel: 't',
          cursorTime: tick,
          cursorLabel,
          blocks: blocks.map((b) => ({ ...b })),
          aux: [
            { label: 'Versions', value: formatChains() },
            { label: 'Snapshots', value: formatSnapshots() },
            ...extraAux,
          ],
        },
      });
    };

    pushStep(
      'Seed Initial Committed Row Versions',
      `Every row starts at committed version v0 (ts=0): ${formatChains()}. Readers will snapshot the clock at BEGIN.`,
      1,
      'ts=0',
    );

    for (const op of input.ops) {
      const start = tick;
      tick += 1;
      const rowIdx = op.tx - 1;

      for (const blk of blocks) {
        if (blk.state === 'active' && !blk.id.startsWith('w-')) blk.state = 'picked';
      }

      if (op.action === 'BEGIN') {
        txs.set(op.tx, { startTs: tick, commitTs: null, status: 'active', writeSet: new Set() });
        blocks.push({ id: `op-${tick}`, label: `T${op.tx} Begin`, start, end: tick, row: rowIdx, state: 'queued' });
        pushStep(
          `T${op.tx} Begins (Snapshot ts=${tick})`,
          `T${op.tx} freezes its snapshot at ts=${tick}; it can read versions committed strictly before ts=${tick} without taking locks.`,
          1,
          `ts=${tick}`,
        );
      } else if (op.action === 'READ' && op.row) {
        const txInfo = txs.get(op.tx)!;
        const chain = versions.get(op.row) ?? [];
        const visible = chain.filter(
          (v) => !v.aborted && (v.writerTx === op.tx || (v.commitTs !== null && v.commitTs < txInfo.startTs)),
        );
        const picked = visible[visible.length - 1];
        reads.push({ tx: op.tx, row: op.row, value: picked.value, version: picked.id });
        blocks.push({ id: `op-${tick}`, label: `T${op.tx} R(${op.row})=${picked.value}`, start, end: tick, row: rowIdx, state: 'active' });

        const newerVersions = chain.filter((v) => !v.aborted && v.id !== picked.id && v.writerTx !== op.tx && (v.commitTs === null || v.commitTs > txInfo.startTs));
        pushStep(
          `T${op.tx} Reads ${op.row} = ${picked.value} (${picked.id})`,
          newerVersions.length > 0
            ? `T${op.tx} (snapshot ts=${txInfo.startTs}) ignores ${newerVersions.map((v) => `${v.id}@${v.commitTs ?? 'uncommitted'}`).join(', ')} and reads ${picked.id}=${picked.value} with zero blocking.`
            : `Latest visible version before ts=${txInfo.startTs} is ${picked.id} (${op.row}=${picked.value}).`,
          3,
          `ts=${tick}`,
          [{ label: `Read(${op.row})`, value: `${picked.value} (${picked.id})`, tone: 'good' }],
        );
      } else if (op.action === 'WRITE' && op.row && op.value !== undefined) {
        const txInfo = txs.get(op.tx)!;
        const chain = versions.get(op.row) ?? [];
        const verId = `v${chain.length}`;
        chain.push({ id: verId, value: op.value, writerTx: op.tx, commitTs: null, aborted: false });
        versions.set(op.row, chain);
        txInfo.writeSet.add(op.row);
        blocks.push({ id: `w-${op.tx}-${tick}`, label: `T${op.tx} W(${op.row}=${op.value})`, start, end: tick, row: rowIdx, state: 'active' });
        pushStep(
          `T${op.tx} Stages ${op.row}=${op.value} (${verId})`,
          `Append uncommitted ${verId} for T${op.tx} without overwriting old versions, so earlier snapshots keep reading undisturbed.`,
          4,
          `ts=${tick}`,
        );
      } else if (op.action === 'COMMIT') {
        const txInfo = txs.get(op.tx)!;
        let conflictRow: string | null = null;
        let winnerTx = 0;

        for (const r of txInfo.writeSet) {
          const hit = (versions.get(r) ?? []).find(
            (v) => !v.aborted && v.writerTx !== op.tx && v.commitTs !== null && v.commitTs > txInfo.startTs,
          );
          if (hit) {
            conflictRow = r;
            winnerTx = hit.writerTx;
            break;
          }
        }

        if (conflictRow) {
          txInfo.status = 'aborted';
          aborted.push(op.tx);
          for (const chain of versions.values()) {
            for (const v of chain) {
              if (v.writerTx === op.tx) v.aborted = true;
            }
          }
          for (const blk of blocks) {
            if (blk.id.startsWith(`w-${op.tx}-`)) blk.state = 'conflict';
          }
          blocks.push({ id: `op-${tick}`, label: `T${op.tx} Abort`, start, end: tick, row: rowIdx, state: 'conflict' });
          pushStep(
            `T${op.tx} Aborts on ${conflictRow} (First-Committer-Wins)`,
            `T${winnerTx} already committed ${conflictRow} after T${op.tx}'s snapshot ts=${txInfo.startTs}. Snapshot Isolation aborts T${op.tx} and drops its staged version.`,
            6,
            `ts=${tick}`,
            [{ label: 'Conflict', value: `${conflictRow} vs T${winnerTx}`, tone: 'highlight' }],
          );
        } else {
          txInfo.status = 'committed';
          txInfo.commitTs = tick;
          committed.push(op.tx);
          for (const chain of versions.values()) {
            for (const v of chain) {
              if (v.writerTx === op.tx && !v.aborted) v.commitTs = tick;
            }
          }
          for (const blk of blocks) {
            if (blk.id.startsWith(`w-${op.tx}-`)) blk.state = 'picked';
          }
          blocks.push({ id: `op-${tick}`, label: `T${op.tx} Commit`, start, end: tick, row: rowIdx, state: 'picked' });
          pushStep(
            `T${op.tx} Commits at ts=${tick}`,
            txInfo.writeSet.size === 0
              ? `Read-only T${op.tx} has no write conflicts and commits cleanly at ts=${tick}.`
              : `No concurrent writer committed [${[...txInfo.writeSet].join(', ')}] since ts=${txInfo.startTs}, so T${op.tx} wins and stamps commitTs=${tick}.`,
            6,
            `ts=${tick}`,
            [{ label: 'Committed', value: committed.map((t) => `T${t}`).join(', '), tone: 'good' }],
          );
        }
      }
    }

    for (const blk of blocks) {
      if (blk.state === 'active') blk.state = 'picked';
    }
    const finalRows: Record<string, number> = {};
    for (const [row, chain] of versions.entries()) {
      const committedVers = chain.filter((v) => !v.aborted && v.commitTs !== null);
      finalRows[row] = committedVers[committedVers.length - 1].value;
    }

    const rowSummary = Object.entries(finalRows).map(([r, v]) => `${r}=${v}`).join(' ');
    pushStep(
      aborted.length > 0 ? `Schedule Finished (T${aborted.join(', T')} Rolled Back)` : 'Schedule Complete Under Snapshot Isolation',
      aborted.length > 0
        ? `Committed [${committed.map((t) => `T${t}`).join(', ')}] and aborted [${aborted.map((t) => `T${t}`).join(', ')}]; final committed state is ${rowSummary}.`
        : `All transactions committed ([${committed.map((t) => `T${t}`).join(', ')}]); final committed state is ${rowSummary}.`,
      6,
      'Done',
      [
        { label: 'Final Rows', value: rowSummary, tone: 'good' },
        { label: 'Aborted', value: aborted.length > 0 ? aborted.map((t) => `T${t}`).join(', ') : 'none', tone: aborted.length > 0 ? 'highlight' : 'good' },
      ],
    );

    return { steps, output: { committed, aborted, reads, finalRows } };
  },
};
