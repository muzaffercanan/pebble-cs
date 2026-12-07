import type {
  AnimationStep,
  AuxItem,
  LaneBlock,
  LaneBlockState,
  ProblemDefinition,
} from '../../engine/types';

export interface TcpWindowInput {
  totalPackets: number;
  windowSize: number;
  dropPacket?: number;
}

export interface TcpWindowOutput {
  delivered: number;
  retransmissions: number;
  rounds: number;
}

const PSEUDOCODE = [
  'base = 0; nextSeq = 0',
  'while base < totalPackets:',
  '  while nextSeq < min(base + W, totalPackets): send(nextSeq++)',
  '  wait for cumulative ACK or timeout',
  '  if ACK(k) arrives: base = k + 1',
  '  if timeout at base: nextSeq = base  // retransmit window',
];

function buildBlocks(
  total: number,
  windowSize: number,
  base: number,
  nextSeq: number,
  lostSeq: number | null,
): LaneBlock[] {
  const blocks: LaneBlock[] = [];
  const winEnd = Math.min(total, base + windowSize);

  for (let i = 0; i < total; i++) {
    let state: LaneBlockState = 'queued';
    if (i < base) state = 'picked';
    else if (i === lostSeq) state = 'conflict';
    else if (i < nextSeq) state = 'active';
    else if (i < winEnd) state = 'idle';

    blocks.push({
      id: `pkt-${i}`,
      label: `P${i}`,
      start: i,
      end: i + 1,
      row: 0,
      state,
    });
  }

  if (base < total) {
    blocks.push({
      id: 'window-span',
      label: `Window [${base}..${winEnd - 1}]`,
      start: base,
      end: winEnd,
      row: 1,
      state: lostSeq !== null ? 'conflict' : 'active',
    });
  } else {
    blocks.push({
      id: 'window-done',
      label: 'All ACKed',
      start: 0,
      end: total,
      row: 1,
      state: 'picked',
    });
  }

  return blocks;
}

export const tcpSlidingWindow: ProblemDefinition<TcpWindowInput, TcpWindowOutput> = {
  slug: 'tcp-sliding-window',
  title: 'TCP Sliding Window & ACKs',
  hook: 'Keep a network pipe full by sending multiple packets in flight while sliding the window forward on each cumulative ACK.',
  course: 'networks',
  difficulty: 'medium',
  stageKind: 'lane',
  intuition:
    'Think of a cardboard frame cut to width W sliding along a numbered strip of envelopes. You can mail every envelope visible inside the frame without waiting, and the frame only shifts right once the receiver confirms the leftmost unacknowledged envelope.',
  timeComplexity: 'O(n + r * W)',
  spaceComplexity: 'O(W)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'smooth',
      label: 'Clean delivery (6 pkts, W=3)',
      input: { totalPackets: 6, windowSize: 3 },
    },
    {
      id: 'packet-loss',
      label: 'Dropped P2 (6 pkts, W=3)',
      input: { totalPackets: 6, windowSize: 3, dropPacket: 2 },
    },
    {
      id: 'tight-window',
      label: 'Narrow window (5 pkts, W=2, drop P3)',
      input: { totalPackets: 5, windowSize: 2, dropPacket: 3 },
    },
  ],
  generate(input) {
    const { totalPackets, windowSize } = input;
    let pendingDrop =
      input.dropPacket !== undefined &&
      input.dropPacket >= 0 &&
      input.dropPacket < totalPackets
        ? input.dropPacket
        : null;

    let base = 0;
    let nextSeq = 0;
    let retransmissions = 0;
    let rounds = 0;
    const steps: AnimationStep[] = [];

    const makeAux = (status: string, tone: AuxItem['tone'] = 'default'): AuxItem[] => [
      { label: 'Window W', value: String(windowSize) },
      { label: 'Base', value: String(base), tone: 'highlight' },
      { label: 'NextSeq', value: String(nextSeq) },
      { label: 'Retransmits', value: String(retransmissions) },
      { label: 'Status', value: status, tone },
    ];

    steps.push({
      title: 'Open sliding window at P0',
      caption: `Sender initializes base=0 and nextSeq=0 with window size W=${windowSize} for ${totalPackets} packets.`,
      codeLine: 1,
      scene: {
        kind: 'lane',
        minTime: 0,
        maxTime: totalPackets,
        unitLabel: 'seq',
        cursorTime: base,
        cursorLabel: 'base',
        blocks: buildBlocks(totalPackets, windowSize, base, nextSeq, null),
        aux: makeAux('Ready'),
      },
    });

    while (base < totalPackets) {
      rounds++;
      const winEnd = Math.min(totalPackets, base + windowSize);
      const sentStart = nextSeq;
      nextSeq = winEnd;

      const sentLabel =
        sentStart === nextSeq - 1 ? `P${sentStart}` : `P${sentStart}..P${nextSeq - 1}`;

      steps.push({
        title: `Send ${sentLabel} into the pipe`,
        caption: `Fill the active window [${base}..${winEnd - 1}] by transmitting ${sentLabel} in flight.`,
        codeLine: 3,
        scene: {
          kind: 'lane',
          minTime: 0,
          maxTime: totalPackets,
          unitLabel: 'seq',
          cursorTime: base,
          cursorLabel: 'base',
          blocks: buildBlocks(totalPackets, windowSize, base, nextSeq, null),
          aux: makeAux(`In flight: ${sentLabel}`, 'highlight'),
        },
      });

      if (pendingDrop !== null && pendingDrop >= base && pendingDrop < nextSeq) {
        const lost = pendingDrop;
        pendingDrop = null;

        if (lost > base) {
          const ackedUpTo = lost - 1;
          base = lost;
          steps.push({
            title: `Cumulative ACK(${ackedUpTo}), P${lost} lost`,
            caption: `Receiver acknowledges through P${ackedUpTo} so base advances to ${base}, but P${lost} is lost and times out.`,
            codeLine: 4,
            scene: {
              kind: 'lane',
              minTime: 0,
              maxTime: totalPackets,
              unitLabel: 'seq',
              cursorTime: base,
              cursorLabel: 'base',
              blocks: buildBlocks(totalPackets, windowSize, base, nextSeq, lost),
              aux: makeAux(`Timeout at P${lost}`),
            },
          });
        } else {
          steps.push({
            title: `Timeout waiting for ACK(${lost})`,
            caption: `Packet P${lost} never reached the receiver, so the sender timer expires at base=${base}.`,
            codeLine: 4,
            scene: {
              kind: 'lane',
              minTime: 0,
              maxTime: totalPackets,
              unitLabel: 'seq',
              cursorTime: base,
              cursorLabel: 'base',
              blocks: buildBlocks(totalPackets, windowSize, base, nextSeq, lost),
              aux: makeAux(`Timeout at P${lost}`),
            },
          });
        }

        const retryCount = nextSeq - base;
        retransmissions += retryCount;
        nextSeq = base;

        steps.push({
          title: `Rewind nextSeq to ${base} (Go-Back-N)`,
          caption: `Reset nextSeq back to base=${base} to retransmit the unacknowledged window (${retryCount} packet${retryCount === 1 ? '' : 's'}).`,
          codeLine: 6,
          scene: {
            kind: 'lane',
            minTime: 0,
            maxTime: totalPackets,
            unitLabel: 'seq',
            cursorTime: base,
            cursorLabel: 'base',
            blocks: buildBlocks(totalPackets, windowSize, base, nextSeq, null),
            aux: makeAux(`Retrying from P${base}`, 'highlight'),
          },
        });
      } else {
        const ackNum = nextSeq - 1;
        base = nextSeq;
        steps.push({
          title: `Receive cumulative ACK(${ackNum})`,
          caption: `All packets through P${ackNum} arrived intact; slide base forward to ${base}.`,
          codeLine: 5,
          scene: {
            kind: 'lane',
            minTime: 0,
            maxTime: totalPackets,
            unitLabel: 'seq',
            cursorTime: base,
            cursorLabel: 'base',
            blocks: buildBlocks(totalPackets, windowSize, base, nextSeq, null),
            aux: makeAux(`ACK(${ackNum}) received`, 'good'),
          },
        });
      }
    }

    steps.push({
      title: 'All packets delivered and ACKed',
      caption: `Completed ${totalPackets} packets in ${rounds} transmission rounds with ${retransmissions} retransmission${retransmissions === 1 ? '' : 's'}.`,
      codeLine: 2,
      scene: {
        kind: 'lane',
        minTime: 0,
        maxTime: totalPackets,
        unitLabel: 'seq',
        cursorTime: totalPackets,
        cursorLabel: 'done',
        blocks: buildBlocks(totalPackets, windowSize, base, nextSeq, null),
        aux: makeAux('Complete', 'good'),
      },
    });

    return {
      steps,
      output: { delivered: totalPackets, retransmissions, rounds },
    };
  },
};
