import type { AnimationStep, AuxItem, LaneBlock, LaneScene, ProblemDefinition } from '../../engine/types';

export interface BucketPacket {
  id: string;
  arrival: number;
  cost: number;
}

export interface TokenBucketInput {
  capacity: number;
  initialTokens: number;
  refillRate: number;
  mode: 'drop' | 'shape';
  packets: BucketPacket[];
}

export interface TokenBucketOutput {
  accepted: string[];
  dropped: string[];
  shaped: string[];
  sendTimes: Record<string, number>;
  finalTokens: number;
}

const PSEUDOCODE = [
  'tokens = initialTokens; lastTime = 0',
  'on time advance to t: tokens = min(capacity, tokens + (t - lastTime) * rate)',
  'on packet(cost) arrival at t:',
  '  if tokens >= cost: spend cost tokens and transmit',
  '  elif mode == "drop": drop packet immediately',
  '  else (shape): hold in FIFO queue until tokens reach cost',
];

export const tokenBucketLimiter: ProblemDefinition<TokenBucketInput, TokenBucketOutput> = {
  slug: 'token-bucket-limiter',
  title: 'Token Bucket Traffic Shaper',
  hook: 'Absorb brief packet bursts using saved tokens while capping steady throughput to a fixed refill rate.',
  course: 'networks',
  difficulty: 'medium',
  stageKind: 'lane',
  intuition:
    'A token bucket fills at a steady drip rate up to a fixed capacity. Each arriving packet must spend tokens equal to its size: saved tokens let short bursts pass immediately, while empty buckets either drop excess packets (policing) or delay them in a FIFO queue until enough tokens refill (shaping).',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(n) in shape mode, O(1) in drop mode',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'burst-and-drop',
      label: 'Policer Burst & Drop (Cap 4, +1/s)',
      input: {
        capacity: 4,
        initialTokens: 4,
        refillRate: 1,
        mode: 'drop',
        packets: [
          { id: 'P1', arrival: 0, cost: 2 },
          { id: 'P2', arrival: 0, cost: 2 },
          { id: 'P3', arrival: 1, cost: 2 },
          { id: 'P4', arrival: 2, cost: 2 },
          { id: 'P5', arrival: 5, cost: 3 },
        ],
      },
    },
    {
      id: 'shaped-fifo-queue',
      label: 'Traffic Shaper Queue (Cap 3, +1/s)',
      input: {
        capacity: 3,
        initialTokens: 2,
        refillRate: 1,
        mode: 'shape',
        packets: [
          { id: 'P1', arrival: 0, cost: 2 },
          { id: 'P2', arrival: 1, cost: 2 },
          { id: 'P3', arrival: 2, cost: 1 },
          { id: 'P4', arrival: 5, cost: 2 },
        ],
      },
    },
    {
      id: 'idle-cap-clamp',
      label: 'Idle Refill Cap Clamp (Cap 3, +1/s)',
      input: {
        capacity: 3,
        initialTokens: 1,
        refillRate: 1,
        mode: 'drop',
        packets: [
          { id: 'P1', arrival: 0, cost: 1 },
          { id: 'P2', arrival: 6, cost: 2 },
          { id: 'P3', arrival: 6, cost: 2 },
          { id: 'P4', arrival: 8, cost: 3 },
        ],
      },
    },
  ],
  generate(input) {
    const { capacity, initialTokens, refillRate, mode } = input;
    const pkts = [...input.packets].map((p, idx) => ({ ...p, row: idx + 1 }))
      .sort((a, b) => a.arrival - b.arrival || a.row - b.row);

    let tokens = Math.min(capacity, initialTokens);
    let lastTime = 0;
    const accepted: string[] = [];
    const dropped: string[] = [];
    const shaped: string[] = [];
    const sendTimes: Record<string, number> = {};
    const blocks: LaneBlock[] = pkts.map((p) => ({
      id: `pkt-${p.id}`,
      label: `${p.id} (${p.cost}t)`,
      start: p.arrival,
      end: p.arrival + 1,
      row: p.row,
      state: 'idle',
    }));
    const byId = new Map(blocks.map((b) => [b.id, b]));
    const steps: AnimationStep[] = [];

    const upsert = (blk: LaneBlock) => {
      const hit = byId.get(blk.id);
      if (hit) Object.assign(hit, blk);
      else { blocks.push(blk); byId.set(blk.id, blk); }
    };

    const settleActive = () => {
      for (const b of blocks) {
        if (b.row > 0 && b.state === 'active') b.state = 'picked';
        if (b.row === 0 && b.state === 'active') b.state = 'idle';
      }
    };

    const record = (title: string, caption: string, codeLine: number, cursorTime: number, extraAux: AuxItem[] = []) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'lane',
          minTime: 0,
          maxTime: 1,
          unitLabel: 's',
          cursorTime,
          cursorLabel: `${cursorTime}s`,
          blocks: blocks.map((b) => ({ ...b })),
          aux: [
            { label: 'Tokens', value: `${tokens}/${capacity}`, tone: tokens > 0 ? 'good' : 'highlight' },
            { label: 'Mode', value: mode === 'drop' ? 'Drop (Police)' : 'Queue (Shape)' },
            ...extraAux,
          ],
        },
      });
    };

    const advanceTo = (t: number) => {
      if (t <= lastTime) return;
      const before = tokens;
      const raw = before + (t - lastTime) * refillRate;
      const clamped = raw > capacity;
      tokens = Math.min(capacity, raw);
      const gained = tokens - before;
      const prevTime = lastTime;
      lastTime = t;
      settleActive();
      upsert({
        id: `refill-${prevTime}-${t}`,
        label: clamped ? `Cap ${tokens}/${capacity}` : `Refill ${before}→${tokens}`,
        start: prevTime,
        end: t,
        row: 0,
        state: clamped ? 'active' : 'idle',
      });
      if (gained > 0 || clamped) {
        record(
          clamped ? `Refill Clamped at Cap ${capacity} (${t}s)` : `Refill +${gained} Token${gained === 1 ? '' : 's'} by ${t}s`,
          clamped
            ? `Over ${t - prevTime}s at +${refillRate}/s, ${raw - before} tokens drip in—clamped at capacity ${capacity} instead of overflowing to ${raw}.`
            : `Over ${t - prevTime}s at +${refillRate}/s, bucket refills from ${before} to ${tokens} token${tokens === 1 ? '' : 's'}.`,
          2,
          t,
          [{ label: 'Elapsed', value: `${t - prevTime}s (+${gained})` }],
        );
      }
    };

    record(
      `Start with ${tokens}/${capacity} Tokens`,
      `Bucket capacity is ${capacity} tokens, refilling at ${refillRate}/s. ${pkts.length} incoming packets wait along rows 1–${pkts.length}.`,
      1,
      0,
      [{ label: 'Rate', value: `+${refillRate}/s` }],
    );

    const queue: (typeof pkts)[number][] = [];
    let nextIdx = 0;

    while (nextIdx < pkts.length || queue.length > 0) {
      const nextArr = nextIdx < pkts.length ? pkts[nextIdx].arrival : Infinity;
      let nextRel = Infinity;
      if (queue.length > 0) {
        const head = queue[0];
        if (head.cost > capacity) nextRel = lastTime;
        else nextRel = lastTime + Math.ceil(Math.max(0, head.cost - tokens) / refillRate);
      }

      if (nextRel <= nextArr && queue.length > 0) {
        const pkt = queue.shift()!;
        advanceTo(nextRel);
        settleActive();
        if (pkt.cost > capacity) {
          dropped.push(pkt.id);
          upsert({ id: `pkt-${pkt.id}`, label: `${pkt.id} > Cap DROP`, start: pkt.arrival, end: pkt.arrival + 1, row: pkt.row, state: 'conflict' });
          record(`Drop ${pkt.id}: Cost Exceeds Capacity`, `${pkt.id} needs ${pkt.cost} tokens, above max capacity ${capacity}.`, 5, nextRel);
        } else {
          tokens -= pkt.cost;
          accepted.push(pkt.id);
          sendTimes[pkt.id] = nextRel;
          const delayed = nextRel > pkt.arrival;
          if (delayed) {
            shaped.push(pkt.id);
            upsert({ id: `pkt-${pkt.id}`, label: `${pkt.id} wait`, start: pkt.arrival, end: nextRel, row: pkt.row, state: 'queued' });
            upsert({ id: `send-${pkt.id}`, label: `${pkt.id} (${pkt.cost}t) ✓`, start: nextRel, end: nextRel + 1, row: pkt.row, state: 'active' });
          } else {
            upsert({ id: `pkt-${pkt.id}`, label: `${pkt.id} (${pkt.cost}t) ✓`, start: nextRel, end: nextRel + 1, row: pkt.row, state: 'active' });
          }
          record(
            delayed ? `Release Shaped ${pkt.id} at ${nextRel}s` : `Pass ${pkt.id} (${pkt.cost} tok) at ${nextRel}s`,
            delayed
              ? `Bucket now holds ${tokens + pkt.cost} tokens after waiting ${nextRel - pkt.arrival}s. Spend ${pkt.cost} to send ${pkt.id}; ${tokens} left.`
              : `Bucket has ${tokens + pkt.cost} >= ${pkt.cost} tokens, so ${pkt.id} passes immediately leaving ${tokens} token${tokens === 1 ? '' : 's'}.`,
            4,
            nextRel,
            [{ label: 'Packet', value: `${pkt.id} (-${pkt.cost}t)`, tone: 'good' }],
          );
        }
      } else {
        const pkt = pkts[nextIdx++];
        advanceTo(pkt.arrival);
        settleActive();
        if (tokens >= pkt.cost && queue.length === 0) {
          tokens -= pkt.cost;
          accepted.push(pkt.id);
          sendTimes[pkt.id] = pkt.arrival;
          upsert({ id: `pkt-${pkt.id}`, label: `${pkt.id} (${pkt.cost}t) ✓`, start: pkt.arrival, end: pkt.arrival + 1, row: pkt.row, state: 'active' });
          record(
            `Pass ${pkt.id} (${pkt.cost} tok) at ${pkt.arrival}s`,
            `Bucket holds ${tokens + pkt.cost} >= ${pkt.cost} tokens, so ${pkt.id} transmits right away leaving ${tokens} token${tokens === 1 ? '' : 's'}.`,
            4,
            pkt.arrival,
            [{ label: 'Packet', value: `${pkt.id} (-${pkt.cost}t)`, tone: 'good' }],
          );
        } else if (mode === 'drop' || pkt.cost > capacity) {
          dropped.push(pkt.id);
          upsert({ id: `pkt-${pkt.id}`, label: `${pkt.id} (${pkt.cost}t) DROP`, start: pkt.arrival, end: pkt.arrival + 1, row: pkt.row, state: 'conflict' });
          record(
            `Drop ${pkt.id} at ${pkt.arrival}s`,
            `${pkt.id} needs ${pkt.cost} tokens, but bucket only has ${tokens}. Policer drops excess traffic immediately.`,
            5,
            pkt.arrival,
            [{ label: 'Dropped', value: `${pkt.id} (${tokens}<${pkt.cost})`, tone: 'highlight' }],
          );
        } else {
          queue.push(pkt);
          const readyAt = pkt.arrival + Math.ceil((pkt.cost - tokens) / refillRate);
          upsert({ id: `pkt-${pkt.id}`, label: `${pkt.id} wait (${tokens}/${pkt.cost}t)`, start: pkt.arrival, end: Math.max(pkt.arrival + 1, readyAt), row: pkt.row, state: 'queued' });
          record(
            `Queue ${pkt.id} at ${pkt.arrival}s (Needs ${pkt.cost - tokens} More)`,
            `Bucket only has ${tokens} of ${pkt.cost} tokens at ${pkt.arrival}s. Hold ${pkt.id} in the shaper queue until tokens refill.`,
            6,
            pkt.arrival,
            [{ label: 'Queued', value: queue.map((q) => q.id).join(', '), tone: 'highlight' }],
          );
        }
      }
    }

    settleActive();
    const maxTime = Math.max(6, ...blocks.map((b) => b.end)) + 1;
    record(
      `Shaping Complete (${accepted.length} Sent, ${dropped.length} Dropped)`,
      `Accepted ${accepted.length} packet(s)${shaped.length > 0 ? ` (${shaped.length} shaped)` : ''} and dropped ${dropped.length}, ending with ${tokens}/${capacity} tokens.`,
      3,
      maxTime - 1,
      [{ label: 'Accepted', value: String(accepted.length), tone: 'good' }, { label: 'Dropped', value: String(dropped.length) }],
    );
    for (const step of steps) (step.scene as LaneScene).maxTime = maxTime;

    return { steps, output: { accepted, dropped, shaped, sendTimes, finalTokens: tokens } };
  },
};
