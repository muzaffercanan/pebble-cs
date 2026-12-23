import type { AnimationStep, ArrayPointer, AuxItem, ProblemDefinition, TileState } from '../../engine/types';

export type TcpRoundEvent = 'ack' | 'dup3' | 'timeout';

export interface TcpCongestionInput {
  initialCwnd: number;
  initialSsthresh: number;
  events: TcpRoundEvent[];
}

export interface TcpCongestionOutput {
  windows: number[];
  finalCwnd: number;
  finalSsthresh: number;
  finalPhase: 'slow-start' | 'congestion-avoidance';
  totalSent: number;
  lossEvents: number;
}

const PSEUDOCODE = [
  'cwnd = 1; ssthresh = initialSsthresh',
  'for each RTT round r (send cwnd segments):',
  '  if all ACKed and cwnd < ssthresh: cwnd = min(cwnd * 2, ssthresh)  // Slow Start',
  '  elif all ACKed: cwnd += 1  // Additive Increase (AIMD)',
  '  if 3 dup ACKs: ssthresh = max(2, floor(cwnd / 2)); cwnd = ssthresh  // Fast Recovery',
  '  if timeout: ssthresh = max(2, floor(cwnd / 2)); cwnd = 1  // Hard Reset',
];

export const tcpCongestionAimd: ProblemDefinition<TcpCongestionInput, TcpCongestionOutput> = {
  slug: 'tcp-congestion-aimd',
  title: 'TCP Slow Start & AIMD Control',
  hook: 'Double the congestion window each RTT until hitting ssthresh, then probe linearly (+1) and cut back on packet loss.',
  course: 'networks',
  difficulty: 'hard',
  stageKind: 'array',
  intuition:
    'A sender does not know the bottleneck bandwidth beforehand, so TCP probes gently from 1 MSS and doubles cwnd every round-trip while packets arrive cleanly (Slow Start). Once cwnd reaches ssthresh, it shifts to cautious +1 linear probing (Additive Increase). Three duplicate ACKs mean packets are still flowing past one drop, so Reno halves cwnd (Multiplicative Decrease); a silent timeout means the pipe stalled, forcing a reset to 1.',
  timeComplexity: 'O(R) rounds',
  spaceComplexity: 'O(R) history',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'sawtooth-reno',
      label: 'AIMD Sawtooth (3-Dup-ACK)',
      input: {
        initialCwnd: 1,
        initialSsthresh: 8,
        events: ['ack', 'ack', 'ack', 'ack', 'ack', 'dup3', 'ack', 'ack', 'ack'],
      },
    },
    {
      id: 'timeout-recovery',
      label: 'Timeout Reset to cwnd = 1',
      input: {
        initialCwnd: 1,
        initialSsthresh: 8,
        events: ['ack', 'ack', 'ack', 'ack', 'timeout', 'ack', 'ack', 'ack', 'ack'],
      },
    },
    {
      id: 'double-loss-clamp',
      label: 'Threshold Clamp & Repeated Loss',
      input: {
        initialCwnd: 1,
        initialSsthresh: 6,
        events: ['ack', 'ack', 'ack', 'dup3', 'ack', 'dup3', 'ack', 'ack', 'ack'],
      },
    },
  ],
  generate(input) {
    let cwnd = input.initialCwnd;
    let ssthresh = input.initialSsthresh;
    const totalRounds = input.events.length + 1;
    const windows: number[] = [cwnd];
    const values: (number | string)[] = Array.from({ length: totalRounds }, (_, i) => (i === 0 ? cwnd : '·'));
    const states: TileState[] = Array.from({ length: totalRounds }, (_, i) => (i === 0 ? 'active' : 'muted'));
    const steps: AnimationStep[] = [];
    let totalSent = 0;
    let lossEvents = 0;

    const phaseOf = (w: number, th: number): 'slow-start' | 'congestion-avoidance' =>
      w < th ? 'slow-start' : 'congestion-avoidance';

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      pointers: ArrayPointer[],
      eventLabel: string,
      extraAux: AuxItem[] = [],
    ) => {
      const phase = phaseOf(cwnd, ssthresh);
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'array',
          values: [...values],
          states: [...states],
          pointers,
          aux: [
            { label: 'cwnd', value: `${cwnd} MSS`, tone: 'highlight' },
            { label: 'ssthresh', value: `${ssthresh} MSS` },
            {
              label: 'Phase',
              value: phase === 'slow-start' ? 'Slow Start (×2)' : 'Cong. Avoid (+1)',
              tone: phase === 'slow-start' ? 'default' : 'good',
            },
            { label: 'Event', value: eventLabel },
            ...extraAux,
          ],
        },
      });
    };

    pushStep(
      `Start at cwnd=${cwnd}, ssthresh=${ssthresh}`,
      `Open the TCP connection conservatively at ${cwnd} MSS. Tiles record cwnd across RTT rounds 0–${totalRounds - 1} (peach = Slow Start, mint = AIMD).`,
      1,
      [{ index: 0, label: 'rtt 0', tone: 'sky' }],
      'init',
    );

    for (let r = 0; r < input.events.length; r++) {
      const ev = input.events[r];
      const prevCwnd = cwnd;
      totalSent += prevCwnd;

      if (ev === 'ack') {
        const inSlowStart = prevCwnd < ssthresh;
        const rawDouble = prevCwnd * 2;
        const clamped = inSlowStart && rawDouble > ssthresh;
        cwnd = inSlowStart ? Math.min(rawDouble, ssthresh) : prevCwnd + 1;
        windows.push(cwnd);
        values[r + 1] = cwnd;
        states[r + 1] = cwnd < ssthresh ? 'active' : 'found';

        const ptrLabel = !inSlowStart ? '+1' : clamped ? `cap ${ssthresh}` : '×2';
        const title = !inSlowStart
          ? `RTT ${r}→${r + 1}: Additive Increase (${prevCwnd}→${cwnd})`
          : clamped
            ? `RTT ${r}→${r + 1}: Slow Start Clamped (${prevCwnd}→${cwnd})`
            : `RTT ${r}→${r + 1}: Slow Start Double (${prevCwnd}→${cwnd})`;
        const caption = !inSlowStart
          ? `All ${prevCwnd} segments ACKed while cwnd >= ssthresh (${ssthresh}). Probe cautiously by +1 MSS to ${cwnd}.`
          : clamped
            ? `Doubling ${prevCwnd} to ${rawDouble} would overshoot ssthresh=${ssthresh}, so clamp at ${cwnd} and enter Congestion Avoidance.`
            : `All ${prevCwnd} segments ACKed below ssthresh=${ssthresh}. Double cwnd to ${cwnd} MSS for RTT ${r + 1}.`;

        pushStep(
          title,
          caption,
          inSlowStart ? 3 : 4,
          [
            { index: r, label: 'acked', tone: 'mint' },
            { index: r + 1, label: ptrLabel, tone: 'sky' },
          ],
          'ACK',
        );
        continue;
      }

      lossEvents += 1;
      const nextSsthresh = Math.max(2, Math.floor(prevCwnd / 2));
      states[r] = 'rejected';

      if (ev === 'dup3') {
        pushStep(
          `RTT ${r}: Triple Duplicate ACKs at cwnd=${prevCwnd}`,
          `One segment dropped, but 3 later packets still triggered duplicate ACKs. Set ssthresh = max(2, floor(${prevCwnd}/2)) = ${nextSsthresh}.`,
          5,
          [{ index: r, label: '3-dup', tone: 'peach' }],
          '3 Dup-ACK',
        );

        ssthresh = nextSsthresh;
        cwnd = nextSsthresh;
        windows.push(cwnd);
        values[r + 1] = cwnd;
        states[r + 1] = cwnd < ssthresh ? 'active' : 'found';

        pushStep(
          `RTT ${r + 1}: Fast Recovery Halves cwnd to ${cwnd}`,
          `Because ACKs are still arriving, Reno avoids resetting to 1 and resumes linear Congestion Avoidance at cwnd=${cwnd}.`,
          5,
          [
            { index: r, label: 'loss', tone: 'peach' },
            { index: r + 1, label: 'MD ÷2', tone: 'mint' },
          ],
          'Fast Recov',
        );
      } else {
        pushStep(
          `RTT ${r}: RTO Timeout at cwnd=${prevCwnd}`,
          `No ACKs returned before the retransmission timer expired—the pipe drained. Cut ssthresh to max(2, floor(${prevCwnd}/2)) = ${nextSsthresh}.`,
          6,
          [{ index: r, label: 'timeout', tone: 'peach' }],
          'Timeout',
        );

        ssthresh = nextSsthresh;
        cwnd = 1;
        windows.push(cwnd);
        values[r + 1] = cwnd;
        states[r + 1] = 'active';

        pushStep(
          `RTT ${r + 1}: Timeout Resets cwnd to 1`,
          `Drop cwnd back to 1 MSS and restart Slow Start until reaching the new threshold ssthresh=${ssthresh}.`,
          6,
          [
            { index: r, label: 'lost', tone: 'peach' },
            { index: r + 1, label: 'reset=1', tone: 'sky' },
          ],
          'Reset SS',
        );
      }
    }

    totalSent += cwnd;
    const finalPhase = phaseOf(cwnd, ssthresh);
    pushStep(
      `Congestion Trace Complete (${totalSent} MSS Sent)`,
      `Completed ${totalRounds} RTT rounds with ${lossEvents} loss event${lossEvents === 1 ? '' : 's'}, ending at cwnd=${cwnd} MSS and ssthresh=${ssthresh} MSS.`,
      2,
      [],
      'done',
      [{ label: 'Total Sent', value: `${totalSent} MSS`, tone: 'good' }],
    );

    return {
      steps,
      output: {
        windows,
        finalCwnd: cwnd,
        finalSsthresh: ssthresh,
        finalPhase,
        totalSent,
        lossEvents,
      },
    };
  },
};
