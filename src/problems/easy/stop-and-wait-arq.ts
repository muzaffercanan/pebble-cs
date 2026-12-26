import type { AnimationStep, AuxItem, LaneBlock, LaneScene, ProblemDefinition } from '../../engine/types';

export type ArqAttemptOutcome = 'ok' | 'drop-data' | 'drop-ack';

export interface StopAndWaitFrameSpec {
  id: string;
  attempts: ArqAttemptOutcome[];
}

export interface StopAndWaitInput {
  sendMs: number;
  oneWayMs: number;
  procMs: number;
  timeoutMs: number;
  frames: StopAndWaitFrameSpec[];
}

export interface StopAndWaitOutput {
  deliveredOrder: string[];
  transmissions: number;
  retransmissions: number;
  duplicatesDiscarded: number;
  totalMs: number;
}

const PSEUDOCODE = [
  'txSeq = 0; expectedSeq = 0',
  'for each frame: send DATA(txSeq) and start RTO timer',
  'if DATA lost on wire: wait until timeout, then retransmit',
  'receiver checks seq == expectedSeq: deliver & flip expectedSeq (else drop dup)',
  'receiver sends ACK(nextExpected = 1 - seq)',
  'if ACK arrives before timeout: stop timer, flip txSeq, advance; else retransmit',
];

export const stopAndWaitArq: ProblemDefinition<StopAndWaitInput, StopAndWaitOutput> = {
  slug: 'stop-and-wait-arq',
  title: 'Stop-and-Wait ARQ Protocol',
  hook: 'Send one frame at a time with a 1-bit tag and a timer so lost packets and lost ACKs still deliver once.',
  course: 'networks',
  difficulty: 'easy',
  stageKind: 'lane',
  intuition:
    'A sender pauses after each frame until the right ACK comes back or its timeout clock runs out. Because a lost ACK looks identical to a lost packet from the sender side, both sides tag frames with a single alternating bit (0 or 1) so the receiver can drop a retransmitted duplicate instead of delivering it twice.',
  timeComplexity: 'O(N + R) frame flights',
  spaceComplexity: 'O(1) 1-bit sequence state',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'two-clean-frames',
      label: 'Clean Delivery (2 Frames)',
      input: {
        sendMs: 4,
        oneWayMs: 6,
        procMs: 4,
        timeoutMs: 24,
        frames: [
          { id: 'F0', attempts: ['ok'] },
          { id: 'F1', attempts: ['ok'] },
        ],
      },
    },
    {
      id: 'lost-data-timeout',
      label: 'Lost Data & Timeout Retry',
      input: {
        sendMs: 4,
        oneWayMs: 6,
        procMs: 4,
        timeoutMs: 24,
        frames: [
          { id: 'F0', attempts: ['ok'] },
          { id: 'F1', attempts: ['drop-data', 'ok'] },
        ],
      },
    },
    {
      id: 'lost-ack-duplicate',
      label: 'Lost ACK & Duplicate Drop',
      input: {
        sendMs: 4,
        oneWayMs: 6,
        procMs: 4,
        timeoutMs: 24,
        frames: [
          { id: 'F0', attempts: ['drop-ack', 'ok'] },
          { id: 'F1', attempts: ['ok'] },
        ],
      },
    },
  ],
  generate(input) {
    const { sendMs, oneWayMs, procMs, timeoutMs, frames } = input;
    const blocks: LaneBlock[] = [];
    const byId = new Map<string, LaneBlock>();
    const steps: AnimationStep[] = [];

    const upsert = (blk: LaneBlock) => {
      const hit = byId.get(blk.id);
      if (hit) Object.assign(hit, blk);
      else {
        blocks.push(blk);
        byId.set(blk.id, blk);
      }
    };

    let t = 0;
    let txSeq: 0 | 1 = 0;
    let expectedSeq: 0 | 1 = 0;
    let transmissions = 0;
    let retransmissions = 0;
    let duplicatesDiscarded = 0;
    const deliveredOrder: string[] = [];

    const record = (title: string, caption: string, codeLine: number, cursorTime: number, extra: AuxItem[] = []) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'lane',
          minTime: 0,
          maxTime: Math.max(1, cursorTime + 2),
          unitLabel: 'ms',
          cursorTime,
          cursorLabel: `${cursorTime}ms`,
          blocks: blocks.map((b) => ({ ...b })),
          aux: [
            { label: 'txSeq', value: String(txSeq) },
            { label: 'expectedSeq', value: String(expectedSeq) },
            { label: 'Delivered', value: deliveredOrder.join(', ') || 'none', tone: deliveredOrder.length > 0 ? 'good' : 'default' },
            ...extra,
          ],
        },
      });
    };

    for (const frame of frames) {
      for (let tryIdx = 0; tryIdx < frame.attempts.length; tryIdx++) {
        const outcome = frame.attempts[tryIdx];
        const tag = `${frame.id}-t${tryIdx}`;
        const sendStart = t;
        const sendEnd = sendStart + sendMs;
        const rtoAt = sendStart + timeoutMs;
        const isRetry = tryIdx > 0;
        transmissions += 1;
        if (isRetry) retransmissions += 1;

        const txBlk: LaneBlock = {
          id: `tx-${tag}`,
          label: `S: ${isRetry ? 'ReTX' : 'TX'} ${frame.id} (s=${txSeq})`,
          start: sendStart,
          end: sendEnd,
          row: 0,
          state: 'active',
        };
        const waitBlk: LaneBlock = {
          id: `wait-${tag}`,
          label: `S: Timer (${timeoutMs}ms)`,
          start: sendEnd,
          end: rtoAt,
          row: 0,
          state: 'queued',
        };
        upsert(txBlk);
        upsert(waitBlk);
        record(
          `${isRetry ? 'Retransmit' : 'Send'} ${frame.id} (seq=${txSeq})`,
          isRetry
            ? `Timer expired, so sender resends ${frame.id} with the same seq=${txSeq} bit and resets its ${timeoutMs}ms clock.`
            : `Sender puts ${frame.id} (seq=${txSeq}) on the wire and starts a ${timeoutMs}ms timeout timer.`,
          2,
          sendEnd,
          [{ label: 'Attempt', value: String(tryIdx + 1) }],
        );
        txBlk.state = 'picked';

        if (outcome === 'drop-data') {
          const dropEnd = sendEnd + oneWayMs;
          upsert({
            id: `rx-${tag}`,
            label: `Wire: ${frame.id} Lost`,
            start: sendEnd,
            end: dropEnd,
            row: 1,
            state: 'conflict',
          });
          waitBlk.state = 'conflict';
          waitBlk.label = `S: Timeout @ ${rtoAt}ms`;
          t = rtoAt;
          record(
            `${frame.id} Lost on Wire — Timeout at ${rtoAt}ms`,
            `${frame.id} vanishes before reaching the receiver. No ACK returns, so the ${timeoutMs}ms clock forces a retry.`,
            3,
            rtoAt,
            [{ label: 'Status', value: 'RTO Timeout', tone: 'highlight' }],
          );
          continue;
        }

        const rxStart = sendEnd + oneWayMs;
        const rxEnd = rxStart + procMs;
        const isDuplicate = txSeq !== expectedSeq;
        if (isDuplicate) {
          duplicatesDiscarded += 1;
        } else {
          deliveredOrder.push(frame.id);
          expectedSeq = expectedSeq === 0 ? 1 : 0;
        }
        const ackExpected = expectedSeq;

        upsert({
          id: `rx-${tag}`,
          label: isDuplicate ? `R: Dup ${frame.id} (Drop)` : `R: Deliver ${frame.id}`,
          start: rxStart,
          end: rxEnd,
          row: 1,
          state: isDuplicate ? 'queued' : 'picked',
        });
        record(
          isDuplicate ? `Receiver Drops Duplicate ${frame.id}` : `Receiver Delivers ${frame.id}`,
          isDuplicate
            ? `Receiver wants seq=${expectedSeq} but got seq=${txSeq}, so it discards the copy instead of double-delivering ${frame.id}.`
            : `Seq=${txSeq} matches expectedSeq, so receiver delivers ${frame.id} upward and flips expectedSeq to ${expectedSeq}.`,
          4,
          rxEnd,
          [{ label: 'Action', value: isDuplicate ? 'Discard Dup' : 'Deliver', tone: isDuplicate ? 'highlight' : 'good' }],
        );

        const ackEnd = rxEnd + oneWayMs;
        if (outcome === 'drop-ack') {
          upsert({
            id: `ack-${tag}`,
            label: `ACK ${ackExpected} Lost`,
            start: rxEnd,
            end: ackEnd,
            row: 2,
            state: 'conflict',
          });
          waitBlk.state = 'conflict';
          waitBlk.label = `S: Timeout @ ${rtoAt}ms`;
          t = rtoAt;
          record(
            `ACK ${ackExpected} Lost — Sender Times Out`,
            `Receiver already delivered ${frame.id}, but ACK ${ackExpected} dropped on the return trip, forcing sender to retry at ${rtoAt}ms.`,
            6,
            rtoAt,
            [{ label: 'Status', value: 'ACK Lost -> RTO', tone: 'highlight' }],
          );
          continue;
        }

        upsert({
          id: `ack-${tag}`,
          label: `R->S: ACK ${ackExpected}`,
          start: rxEnd,
          end: ackEnd,
          row: 2,
          state: 'picked',
        });
        waitBlk.end = ackEnd;
        waitBlk.state = 'picked';
        waitBlk.label = `S: Got ACK ${ackExpected}`;
        txSeq = txSeq === 0 ? 1 : 0;
        t = ackEnd;
        record(
          `Sender Gets ACK ${ackExpected} at ${ackEnd}ms`,
          `ACK ${ackExpected} arrives before the ${rtoAt}ms deadline. Sender cancels its timer and flips txSeq to ${txSeq}.`,
          6,
          ackEnd,
          [{ label: 'ACK', value: `ACK ${ackExpected}`, tone: 'good' }],
        );
      }
    }

    const totalMs = t;
    const maxEnd = steps.reduce(
      (m, s) => Math.max(m, ...(s.scene as LaneScene).blocks.map((b) => b.end)),
      totalMs,
    );
    const maxTime = maxEnd + 2;
    for (const step of steps) {
      (step.scene as LaneScene).maxTime = maxTime;
    }

    return {
      steps,
      output: { deliveredOrder, transmissions, retransmissions, duplicatesDiscarded, totalMs },
    };
  },
};
