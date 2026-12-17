import type { AnimationStep, AuxItem, LaneBlock, ProblemDefinition } from '../../engine/types';

export interface ShardSpec {
  id: string;
  netMs: number;
  walMs: number;
  vote: 'yes' | 'no' | 'timeout';
}

export interface TwoPhaseCommitInput {
  txId: string;
  timeoutMs: number;
  shards: ShardSpec[];
}

export interface TwoPhaseCommitOutput {
  decision: 'COMMIT' | 'ABORT';
  yesVotes: string[];
  noVotes: string[];
  timedOut: string[];
  acks: number;
  totalMs: number;
}

const PSEUDOCODE = [
  'Phase 1: TM logs PREPARE and sends Prepare(tx) to all shards',
  'each shard locks rows, flushes WAL, and replies YES or NO',
  'TM waits for all votes or timeout expiration',
  'if all shards vote YES: TM logs COMMIT (decision = COMMIT)',
  'else (any NO or timeout): TM logs ABORT (decision = ABORT)',
  'Phase 2: broadcast decision; shards finalize & send ACK',
];

export const twoPhaseCommitDb: ProblemDefinition<TwoPhaseCommitInput, TwoPhaseCommitOutput> = {
  slug: 'two-phase-commit-db',
  title: 'Distributed Two-Phase Commit (2PC)',
  hook: 'Keep multi-shard transactions atomic with a Prepare voting barrier before issuing a global Commit or Abort.',
  course: 'databases',
  difficulty: 'hard',
  stageKind: 'lane',
  intuition:
    'A transaction spanning several shards must finish everywhere or nowhere. In Phase 1, the coordinator writes PREPARE to its log and waits until every shard flushes its own write-ahead log and promises it can commit. Only unanimous YES votes trigger Phase 2 COMMIT; one NO vote or a silent shard forces an ABORT across every participant.',
  timeComplexity: 'O(N) messages (2 RTT)',
  spaceComplexity: 'O(N) coordinator log',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'all-yes-commit',
      label: 'Unanimous Commit (3 shards)',
      input: {
        txId: 'TX-41',
        timeoutMs: 32,
        shards: [
          { id: 'S1', netMs: 4, walMs: 6, vote: 'yes' },
          { id: 'S2', netMs: 6, walMs: 9, vote: 'yes' },
          { id: 'S3', netMs: 5, walMs: 7, vote: 'yes' },
        ],
      },
    },
    {
      id: 'shard-vote-abort',
      label: 'Single NO Vote Aborts All',
      input: {
        txId: 'TX-42',
        timeoutMs: 32,
        shards: [
          { id: 'S1', netMs: 3, walMs: 4, vote: 'yes' },
          { id: 'S2', netMs: 4, walMs: 6, vote: 'no' },
          { id: 'S3', netMs: 6, walMs: 8, vote: 'yes' },
        ],
      },
    },
    {
      id: 'participant-timeout',
      label: 'Shard Timeout Forces Abort',
      input: {
        txId: 'TX-43',
        timeoutMs: 25,
        shards: [
          { id: 'S1', netMs: 4, walMs: 5, vote: 'yes' },
          { id: 'S2', netMs: 5, walMs: 6, vote: 'yes' },
          { id: 'S3', netMs: 5, walMs: 6, vote: 'timeout' },
        ],
      },
    },
  ],
  generate(input) {
    const { txId, timeoutMs, shards } = input;
    const prepEnd = 5;
    const deadline = prepEnd + timeoutMs;

    const shardMeta = shards.map((s, idx) => {
      const arrivePrep = prepEnd + s.netMs;
      const prepDone = arrivePrep + s.walMs;
      const voteAt = prepDone + s.netMs;
      return { ...s, row: idx + 1, arrivePrep, prepDone, voteAt };
    });

    const replies = shardMeta
      .filter((s) => s.vote !== 'timeout')
      .sort((a, b) => a.voteAt - b.voteAt || a.row - b.row);
    const firstNo = replies.find((s) => s.vote === 'no');
    const timedOut = shardMeta.filter((s) => s.vote === 'timeout').map((s) => s.id);
    const decision: 'COMMIT' | 'ABORT' = !firstNo && timedOut.length === 0 ? 'COMMIT' : 'ABORT';
    const decisionAt = firstNo
      ? firstNo.voteAt
      : timedOut.length > 0
        ? deadline
        : replies[replies.length - 1]?.voteAt ?? prepEnd;
    const decideEnd = decisionAt + 5;

    const phase2Plan = shardMeta.map((s) => {
      const p2Arrive = decideEnd + s.netMs;
      if (s.vote === 'timeout') return { shard: s, p2Start: p2Arrive, p2End: p2Arrive + 6, ackAt: null };
      const p2Start = Math.max(p2Arrive, s.prepDone);
      const p2End = p2Start + 5;
      return { shard: s, p2Start, p2End, ackAt: p2End + s.netMs };
    });

    const maxAck = phase2Plan.reduce((m, p) => Math.max(m, p.ackAt ?? p.p2End), decideEnd + 6);
    const maxTime = maxAck + 2;

    const blocks: LaneBlock[] = [];
    const byId = new Map<string, LaneBlock>();
    const steps: AnimationStep[] = [];
    const upsertBlock = (blk: LaneBlock) => {
      const existing = byId.get(blk.id);
      if (existing) Object.assign(existing, blk);
      else { blocks.push(blk); byId.set(blk.id, blk); }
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
          unitLabel: 'ms',
          cursorTime,
          cursorLabel: `${cursorTime}ms`,
          blocks: blocks.map((b) => ({ ...b })),
          aux,
        },
      });
    };

    upsertBlock({ id: 'tm-prep', label: `TM: Prepare ${txId}`, start: 0, end: prepEnd, row: 0, state: 'active' });
    record(
      `Phase 1: Coordinator Prepares ${txId}`,
      `TM writes PREPARE to its WAL and broadcasts Prepare(${txId}) to all ${shards.length} shards.`,
      1,
      prepEnd,
      [{ label: 'Phase', value: '1 (Prepare)' }, { label: 'Votes', value: `0/${shards.length}` }],
    );

    byId.get('tm-prep')!.state = 'picked';
    upsertBlock({ id: 'tm-wait', label: `TM: Wait (0/${shards.length})`, start: prepEnd, end: decisionAt, row: 0, state: 'queued' });
    for (const s of shardMeta) {
      if (s.vote === 'timeout') {
        upsertBlock({ id: `p1-${s.id}`, label: `${s.id}: Silent (timeout)`, start: s.arrivePrep, end: deadline, row: s.row, state: 'conflict' });
      } else {
        upsertBlock({
          id: `p1-${s.id}`,
          label: `${s.id}: ${s.vote === 'yes' ? 'WAL + YES' : 'Conflict (NO)'}`,
          start: s.arrivePrep,
          end: s.prepDone,
          row: s.row,
          state: s.vote === 'yes' ? 'active' : 'conflict',
        });
      }
    }
    record(
      'Shards Flush WAL & Vote',
      'Each shard locks the touched rows and flushes an undo/redo log before sending VOTE_YES or VOTE_NO.',
      2,
      Math.min(decisionAt, prepEnd + 6),
      [{ label: 'Deadline', value: `${deadline}ms` }, { label: 'Votes', value: `0/${shards.length}` }],
    );

    const yesVotes: string[] = [];
    const noVotes: string[] = [];
    for (const s of replies) {
      if (s.voteAt > decisionAt) break;
      const blk = byId.get(`p1-${s.id}`)!;
      if (s.vote === 'yes') {
        yesVotes.push(s.id);
        blk.state = 'picked';
        byId.get('tm-wait')!.label = `TM: Wait (${yesVotes.length}/${shards.length} YES)`;
        record(
          `${s.id} Votes YES`,
          `${s.id} flushed its WAL and commits to wait in PREPARED state (${yesVotes.length}/${shards.length} YES).`,
          3,
          s.voteAt,
          [{ label: 'YES Votes', value: yesVotes.join(', '), tone: 'good' }, { label: 'Barrier', value: `${yesVotes.length}/${shards.length}` }],
        );
      } else {
        noVotes.push(s.id);
        byId.get('tm-wait')!.state = 'conflict';
        byId.get('tm-wait')!.label = `TM: ${s.id} Voted NO`;
        record(
          `${s.id} Votes NO — Early Abort`,
          `${s.id} hit a conflict and cannot commit. Because 2PC requires unanimity, TM aborts right away.`,
          5,
          s.voteAt,
          [{ label: 'NO Vote', value: s.id, tone: 'highlight' }, { label: 'YES So Far', value: yesVotes.join(', ') || 'none' }],
        );
        break;
      }
    }

    if (timedOut.length > 0 && !firstNo) {
      byId.get('tm-wait')!.state = 'conflict';
      byId.get('tm-wait')!.label = `TM: Timeout (${timedOut.join(',')})`;
      record(
        `Prepare Timeout at ${deadline}ms`,
        `${timedOut.join(', ')} failed to vote before ${deadline}ms, so TM treats missing replies as ABORT.`,
        5,
        deadline,
        [{ label: 'Timed Out', value: timedOut.join(', '), tone: 'highlight' }, { label: 'YES Votes', value: yesVotes.join(', ') || 'none' }],
      );
    }

    upsertBlock({
      id: 'tm-decide',
      label: `TM: Log ${decision}`,
      start: decisionAt,
      end: decideEnd,
      row: 0,
      state: decision === 'COMMIT' ? 'picked' : 'active',
    });
    record(
      `Coordinator Logs ${decision}`,
      decision === 'COMMIT'
        ? `All ${shards.length} shards voted YES. TM writes COMMIT to durable storage—the outcome is now irreversible.`
        : `TM writes ABORT to its durable log and prepares to release locks across all shards.`,
      decision === 'COMMIT' ? 4 : 5,
      decideEnd,
      [{ label: 'Decision', value: decision, tone: decision === 'COMMIT' ? 'good' : 'highlight' }],
    );

    let acks = 0;
    for (const p of phase2Plan) {
      const s = p.shard;
      if (s.vote === 'timeout') {
        upsertBlock({ id: `p2-${s.id}`, label: `${s.id}: Retry pending`, start: p.p2Start, end: p.p2End, row: s.row, state: 'conflict' });
      } else {
        acks += 1;
        upsertBlock({
          id: `p2-${s.id}`,
          label: decision === 'COMMIT' ? `${s.id}: Commit+ACK` : `${s.id}: Undo+ACK`,
          start: p.p2Start,
          end: p.p2End,
          row: s.row,
          state: 'picked',
        });
      }
    }
    upsertBlock({
      id: 'tm-done',
      label: `TM: ${decision} Done`,
      start: Math.max(decideEnd, maxAck - 5),
      end: maxAck,
      row: 0,
      state: decision === 'COMMIT' ? 'picked' : 'active',
    });
    record(
      `Phase 2 Complete (${decision})`,
      timedOut.length > 0
        ? `Reachable shards undo locks and ACK (${acks}/${shards.length}); ${timedOut.join(', ')} will receive ABORT on recovery.`
        : `All ${acks} shards apply ${decision}, drop locks, and ACK TM by ${maxAck}ms.`,
      6,
      maxAck,
      [
        { label: 'Decision', value: decision, tone: decision === 'COMMIT' ? 'good' : 'highlight' },
        { label: 'ACKs', value: `${acks}/${shards.length}`, tone: acks === shards.length ? 'good' : 'default' },
        { label: 'Total Time', value: `${maxAck}ms` },
      ],
    );

    return {
      steps,
      output: { decision, yesVotes, noVotes, timedOut, acks, totalMs: maxAck },
    };
  },
};
