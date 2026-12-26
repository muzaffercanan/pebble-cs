import type { AnimationStep, AuxItem, LaneBlock, ProblemDefinition } from '../../engine/types';

export interface WalRecord {
  lsn: number;
  kind: 'CKPT' | 'UPDATE' | 'COMMIT';
  tx?: string;
  page?: string;
  ckptAtt?: string[];
  ckptDpt?: Record<string, number>;
}

export interface AriesWalInput {
  diskPageLsn: Record<string, number>;
  records: WalRecord[];
}

export interface AriesWalOutput {
  redoStartLsn: number | null;
  winners: string[];
  losers: string[];
  redoneLsns: number[];
  skippedRedoLsns: number[];
  undoneLsns: number[];
  clrsWritten: number;
  finalPageLsn: Record<string, number>;
}

const PSEUDOCODE = [
  'Analysis: start at CKPT; seed ATT (active tx) and DPT (page -> recLSN)',
  'scan forward: UPDATE adds tx/DPT[page]; COMMIT removes tx as winner',
  'Redo: scan from min(DPT.recLSN); replay UPDATE if pageLSN < LSN',
  'skip UPDATE if page not dirty, LSN < recLSN, or disk pageLSN >= LSN',
  'Undo: push loser lastLSNs to max-heap; pop highest LSN',
  'undo write on page, write CLR(undoNextLSN = prevLSN), push prevLSN',
];

const fmtMap = (m: Record<string, number>) =>
  Object.keys(m).length ? Object.entries(m).map(([k, v]) => `${k}:${v}`).join(' ') : 'empty';

export const ariesWalRecovery: ProblemDefinition<AriesWalInput, AriesWalOutput> = {
  slug: 'aries-wal-recovery',
  title: 'Database ARIES WAL Recovery',
  hook: 'Rebuild active tables after a crash, repeat history for dirty pages, then undo losers backward with CLRs.',
  course: 'databases',
  difficulty: 'hard',
  stageKind: 'lane',
  intuition:
    'After a sudden crash, disk holds some flushed pages and misses others. ARIES recovers safely in three passes: Analysis scans from the checkpoint to find uncommitted losers and the earliest dirty-page recLSN, Redo replays every logged write whose disk pageLSN is still behind (even losers!), and Undo rolls back losers from highest LSN down while logging CLRs.',
  timeComplexity: 'O(L) 3-pass log scan',
  spaceComplexity: 'O(T + P) ATT and DPT',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'winner-and-loser',
      label: 'Winner + Loser & Flushed Page',
      input: {
        diskPageLsn: { P1: 1, P2: 0 },
        records: [
          { lsn: 1, kind: 'UPDATE', tx: 'T1', page: 'P1' },
          { lsn: 2, kind: 'CKPT', ckptAtt: ['T1'], ckptDpt: { P1: 1 } },
          { lsn: 3, kind: 'UPDATE', tx: 'T2', page: 'P2' },
          { lsn: 4, kind: 'COMMIT', tx: 'T1' },
          { lsn: 5, kind: 'UPDATE', tx: 'T2', page: 'P1' },
          { lsn: 6, kind: 'UPDATE', tx: 'T2', page: 'P2' },
        ],
      },
    },
    {
      id: 'interleaved-losers',
      label: 'Two Interleaved Losers (Max-LSN Undo)',
      input: {
        diskPageLsn: { P1: 4, P2: 0 },
        records: [
          { lsn: 1, kind: 'UPDATE', tx: 'T3', page: 'P1' },
          { lsn: 2, kind: 'CKPT', ckptAtt: ['T3'], ckptDpt: { P1: 1 } },
          { lsn: 3, kind: 'COMMIT', tx: 'T3' },
          { lsn: 4, kind: 'UPDATE', tx: 'T1', page: 'P2' },
          { lsn: 5, kind: 'UPDATE', tx: 'T2', page: 'P1' },
          { lsn: 6, kind: 'UPDATE', tx: 'T1', page: 'P1' },
        ],
      },
    },
    {
      id: 'no-loser-fast-undo',
      label: 'Committed Winners Only (Zero Undo)',
      input: {
        diskPageLsn: { P1: 2, P2: 2 },
        records: [
          { lsn: 1, kind: 'UPDATE', tx: 'T1', page: 'P1' },
          { lsn: 2, kind: 'COMMIT', tx: 'T1' },
          { lsn: 3, kind: 'CKPT', ckptAtt: [], ckptDpt: {} },
          { lsn: 4, kind: 'UPDATE', tx: 'T2', page: 'P2' },
          { lsn: 5, kind: 'COMMIT', tx: 'T2' },
        ],
      },
    },
  ],
  generate(input) {
    const { records } = input;
    const pageLsn: Record<string, number> = { ...input.diskPageLsn };
    const maxTime = records.length;
    const byLsn = new Map(records.map((r) => [r.lsn, r]));
    const prevLsn = new Map<number, number | null>();
    const txLast = new Map<string, number>();

    for (const r of records) {
      if (r.tx) {
        prevLsn.set(r.lsn, txLast.get(r.tx) ?? null);
        txLast.set(r.tx, r.lsn);
      }
    }

    const blocks: LaneBlock[] = records.map((r) => ({
      id: `wal-${r.lsn}`,
      label:
        r.kind === 'CKPT'
          ? `L${r.lsn} CKPT`
          : r.kind === 'COMMIT'
            ? `L${r.lsn} ${r.tx} CMT`
            : `L${r.lsn} ${r.tx}:${r.page}`,
      start: r.lsn - 1,
      end: r.lsn,
      row: 0,
      state: 'idle',
    }));
    const blockById = new Map(blocks.map((b) => [b.id, b]));
    const steps: AnimationStep[] = [];

    const addBlock = (blk: LaneBlock) => {
      const hit = blockById.get(blk.id);
      if (hit) Object.assign(hit, blk);
      else {
        blocks.push(blk);
        blockById.set(blk.id, blk);
      }
    };
    const settlePass = (prefix: string) => {
      for (const b of blocks) {
        if (b.id.startsWith(prefix) && b.state === 'active') b.state = 'picked';
      }
    };
    const record = (title: string, caption: string, codeLine: number, cursorTime: number, aux: AuxItem[]) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'lane',
          minTime: 0,
          maxTime,
          cursorTime,
          cursorLabel: `LSN ${cursorTime}`,
          blocks: blocks.map((b) => ({ ...b })),
          aux,
        },
      });
    };

    const ckpt = records.find((r) => r.kind === 'CKPT') ?? records[0];
    record(
      'Crash State: WAL & Disk pageLSNs',
      `Database restarts with WAL LSNs 1..${records.length} on disk (Row 0) and pageLSNs (${fmtMap(pageLsn)}). Recovery starts at CKPT LSN ${ckpt.lsn}.`,
      1,
      ckpt.lsn,
      [{ label: 'Phase', value: 'Crash Init' }, { label: 'Disk pageLSN', value: fmtMap(pageLsn) }],
    );

    // Phase 1: Analysis
    const att = new Map<string, number>();
    const dpt: Record<string, number> = { ...(ckpt.ckptDpt ?? {}) };
    const winners: string[] = [];
    for (const tx of ckpt.ckptAtt ?? []) {
      const last = records.filter((r) => r.lsn < ckpt.lsn && r.tx === tx).pop();
      if (last) att.set(tx, last.lsn);
    }

    for (const r of records) {
      if (r.lsn < ckpt.lsn) continue;
      settlePass('ana-');
      if (r.lsn > ckpt.lsn) {
        if (r.kind === 'UPDATE' && r.tx && r.page) {
          att.set(r.tx, r.lsn);
          if (dpt[r.page] === undefined) dpt[r.page] = r.lsn;
        } else if (r.kind === 'COMMIT' && r.tx) {
          att.delete(r.tx);
          winners.push(r.tx);
        }
      }
      addBlock({ id: `ana-${r.lsn}`, label: `ANA L${r.lsn}`, start: r.lsn - 1, end: r.lsn, row: 1, state: 'active' });
      const attLabel = [...att.entries()].map(([k, v]) => `${k}@${v}`).join(' ') || 'none';
      record(
        r.lsn === ckpt.lsn ? `Analysis Seed at CKPT (L${r.lsn})` : `Analysis L${r.lsn}: ${r.tx ?? ''} ${r.kind}`,
        r.lsn === ckpt.lsn
          ? `Load checkpoint tables: ATT=[${attLabel}], DPT={${fmtMap(dpt)}}.`
          : r.kind === 'COMMIT'
            ? `${r.tx} committed at LSN ${r.lsn}, so drop ${r.tx} from ATT (winner—no undo needed).`
            : `${r.tx} updated ${r.page} at LSN ${r.lsn}: set ATT[${r.tx}]=${r.lsn}${dpt[r.page!] === r.lsn ? ` and record DPT[${r.page}]=${r.lsn}` : ''}.`,
        r.lsn === ckpt.lsn ? 1 : 2,
        r.lsn,
        [
          { label: 'ATT', value: attLabel },
          { label: 'DPT', value: fmtMap(dpt), tone: 'highlight' },
        ],
      );
    }
    settlePass('ana-');

    const losers = [...att.keys()];
    const dptVals = Object.values(dpt);
    const redoStartLsn = dptVals.length > 0 ? Math.min(...dptVals) : null;

    // Phase 2: Redo
    const redoneLsns: number[] = [];
    const skippedRedoLsns: number[] = [];
    if (redoStartLsn !== null) {
      for (const r of records) {
        if (r.lsn < redoStartLsn || r.kind !== 'UPDATE' || !r.page) continue;
        settlePass('redo-');
        const recLsn = dpt[r.page];
        const diskLsn = pageLsn[r.page] ?? 0;
        const needsRedo = recLsn !== undefined && r.lsn >= recLsn && diskLsn < r.lsn;

        if (needsRedo) {
          pageLsn[r.page] = r.lsn;
          redoneLsns.push(r.lsn);
          addBlock({ id: `redo-${r.lsn}`, label: `REDO L${r.lsn}`, start: r.lsn - 1, end: r.lsn, row: 2, state: 'active' });
          record(
            `Redo L${r.lsn}: Replay ${r.tx} on ${r.page}`,
            `Disk ${r.page} has pageLSN=${diskLsn} < ${r.lsn} (and ${r.lsn} >= recLSN ${recLsn}), so repeat history and bump ${r.page} to ${r.lsn}.`,
            3,
            r.lsn,
            [{ label: 'Phase', value: 'Redo', tone: 'highlight' }, { label: 'Disk pageLSN', value: fmtMap(pageLsn), tone: 'good' }],
          );
        } else {
          skippedRedoLsns.push(r.lsn);
          addBlock({ id: `redo-${r.lsn}`, label: `SKIP L${r.lsn}`, start: r.lsn - 1, end: r.lsn, row: 2, state: 'queued' });
          record(
            `Redo Skip L${r.lsn}: ${r.page} Already >= ${r.lsn}`,
            `Disk ${r.page} already holds pageLSN=${diskLsn} >= ${r.lsn}, so this write was flushed before the crash and is skipped.`,
            4,
            r.lsn,
            [{ label: 'Phase', value: 'Redo (Skip)' }, { label: 'Disk pageLSN', value: fmtMap(pageLsn) }],
          );
        }
      }
      settlePass('redo-');
    }

    // Phase 3: Undo
    const undoneLsns: number[] = [];
    let clrsWritten = 0;
    let nextClrLsn = records.length + 1;
    const toUndo = new Set<number>(att.values());

    while (toUndo.size > 0) {
      const targetLsn = Math.max(...toUndo);
      toUndo.delete(targetLsn);
      settlePass('clr-');

      const rec = byLsn.get(targetLsn)!;
      const prev = prevLsn.get(targetLsn) ?? null;
      const clrLsn = nextClrLsn++;
      clrsWritten += 1;
      undoneLsns.push(targetLsn);
      if (rec.page) pageLsn[rec.page] = clrLsn;
      if (prev !== null) toUndo.add(prev);

      blockById.get(`wal-${targetLsn}`)!.state = 'conflict';
      addBlock({ id: `clr-${targetLsn}`, label: `CLR L${clrLsn}`, start: targetLsn - 1, end: targetLsn, row: 3, state: 'active' });
      record(
        `Undo L${targetLsn} (${rec.tx}:${rec.page}) -> CLR L${clrLsn}`,
        prev !== null
          ? `Pop max LSN ${targetLsn} for loser ${rec.tx}, undo ${rec.page}, write CLR L${clrLsn} (undoNextLSN=${prev}), and push L${prev}.`
          : `Pop max LSN ${targetLsn} for loser ${rec.tx}, undo ${rec.page}, write final CLR L${clrLsn} (undoNextLSN=0). ${rec.tx} is rolled back.`,
        prev !== null ? 6 : 5,
        targetLsn - 1,
        [
          { label: 'Phase', value: 'Undo', tone: 'highlight' },
          { label: 'CLRs', value: String(clrsWritten) },
          { label: 'Disk pageLSN', value: fmtMap(pageLsn) },
        ],
      );
    }
    settlePass('clr-');

    record(
      losers.length === 0 ? 'Recovery Complete (Zero Undo Needed)' : `Recovery Complete (${clrsWritten} CLR${clrsWritten === 1 ? '' : 's'} Logged)`,
      losers.length === 0
        ? `Redo restored ${redoneLsns.length} write(s), and ATT had zero losers—database is consistent with no rollback required.`
        : `Rolled back loser(s) [${losers.join(', ')}] in reverse LSN order [${undoneLsns.join(', ')}] while preserving winner(s) [${winners.join(', ')}].`,
      losers.length === 0 ? 3 : 6,
      maxTime,
      [
        { label: 'Winners', value: winners.join(', ') || 'none', tone: 'good' },
        { label: 'Losers', value: losers.join(', ') || 'none' },
        { label: 'CLRs', value: String(clrsWritten), tone: 'good' },
      ],
    );

    return {
      steps,
      output: {
        redoStartLsn,
        winners,
        losers,
        redoneLsns,
        skippedRedoLsns,
        undoneLsns,
        clrsWritten,
        finalPageLsn: pageLsn,
      },
    };
  },
};
