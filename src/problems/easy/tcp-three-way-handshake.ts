import type {
  AnimationStep,
  AuxItem,
  LaneBlock,
  ProblemDefinition,
} from '../../engine/types';

export interface TcpHandshakeInput {
  clientIsn: number;
  serverIsn: number;
  oneWayMs: number;
  dropFirstSyn: boolean;
  rtoMs?: number;
}

export interface TcpHandshakeOutput {
  establishedAtMs: number;
  clientNextSeq: number;
  serverNextSeq: number;
  retransmissions: number;
}

export const tcpThreeWayHandshake: ProblemDefinition<
  TcpHandshakeInput,
  TcpHandshakeOutput
> = {
  slug: 'tcp-three-way-handshake',
  title: 'TCP Three-Way Handshake',
  hook: 'Synchronize sequence numbers in both directions with SYN, SYN-ACK, and ACK before data flows.',
  course: 'networks',
  difficulty: 'easy',
  stageKind: 'lane',
  intuition:
    'Before two hosts trade bytes, each side picks a starting sequence number and confirms the other side can hear it. First the client sends SYN with its starting number, then the server replies with SYN-ACK to acknowledge that number and announce its own, and finally the client sends ACK. Three flights prove two-way reachability and align both byte counters.',
  timeComplexity: 'O(1)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'client sends SYN(seq = c) -> state SYN-SENT',
    'if SYN is lost: wait RTO and retransmit SYN',
    'server receives SYN -> state SYN-RCVD',
    'server sends SYN-ACK(seq = s, ack = c + 1)',
    'client receives SYN-ACK -> state ESTABLISHED',
    'client sends ACK(seq = c + 1, ack = s + 1)',
    'server receives ACK -> state ESTABLISHED',
  ],
  presets: [
    {
      id: 'clean-lan',
      label: 'Clean handshake (20ms link)',
      input: {
        clientIsn: 100,
        serverIsn: 300,
        oneWayMs: 20,
        dropFirstSyn: false,
      },
    },
    {
      id: 'lost-syn',
      label: 'Dropped SYN with retransmit',
      input: {
        clientIsn: 500,
        serverIsn: 800,
        oneWayMs: 15,
        dropFirstSyn: true,
        rtoMs: 40,
      },
    },
    {
      id: 'high-latency',
      label: 'High-latency link (45ms)',
      input: {
        clientIsn: 1000,
        serverIsn: 2500,
        oneWayMs: 45,
        dropFirstSyn: false,
      },
    },
  ],
  generate(input) {
    const { clientIsn, serverIsn, oneWayMs, dropFirstSyn } = input;
    const rtoMs = input.rtoMs ?? oneWayMs * 2;
    const synStart = dropFirstSyn ? rtoMs : 0;
    const synEnd = synStart + oneWayMs;
    const synAckEnd = synEnd + oneWayMs;
    const ackEnd = synAckEnd + oneWayMs;
    const maxTime = ackEnd + Math.max(10, Math.round(oneWayMs * 0.5));

    const steps: AnimationStep[] = [];
    const blocks: LaneBlock[] = [];

    const snap = (cursorTime: number, cursorLabel: string, aux: AuxItem[]) => ({
      kind: 'lane' as const,
      minTime: 0,
      maxTime,
      unitLabel: 'ms',
      cursorTime,
      cursorLabel,
      blocks: blocks.map((b) => ({ ...b })),
      aux,
    });

    if (dropFirstSyn) {
      blocks.push({
        id: 'syn-lost',
        label: `SYN seq=${clientIsn} (lost)`,
        start: 0,
        end: oneWayMs,
        row: 0,
        state: 'conflict',
      });
      steps.push({
        title: 'First SYN lost in transit',
        caption: `Client sends SYN(seq=${clientIsn}) and enters SYN-SENT, but the segment is dropped before reaching the server.`,
        codeLine: 1,
        scene: snap(oneWayMs, `${oneWayMs}ms`, [
          { label: 'Client', value: 'SYN-SENT', tone: 'highlight' },
          { label: 'Server', value: 'LISTEN' },
          { label: 'Event', value: 'Packet Drop' },
        ]),
      });

      blocks.push({
        id: 'rto-wait',
        label: `RTO wait (${rtoMs}ms)`,
        start: oneWayMs,
        end: rtoMs,
        row: 0,
        state: 'queued',
      });
      steps.push({
        title: 'Retransmission timer expires',
        caption: `No SYN-ACK arrives before t=${rtoMs}ms, so the client timer expires and triggers a SYN retry.`,
        codeLine: 2,
        scene: snap(rtoMs, `${rtoMs}ms`, [
          { label: 'Client', value: 'SYN-SENT', tone: 'highlight' },
          { label: 'Server', value: 'LISTEN' },
          { label: 'Retries', value: '1' },
        ]),
      });
    }

    blocks.push({
      id: 'syn',
      label: `C→S SYN seq=${clientIsn}`,
      start: synStart,
      end: synEnd,
      row: 0,
      state: 'active',
    });
    steps.push({
      title: dropFirstSyn ? 'Retransmit SYN arrives' : 'Client sends SYN',
      caption: `Client sends SYN(seq=${clientIsn}) across the wire; it reaches the server at t=${synEnd}ms.`,
      codeLine: 3,
      scene: snap(synEnd, `${synEnd}ms`, [
        { label: 'Client', value: 'SYN-SENT' },
        { label: 'Server', value: 'SYN-RCVD', tone: 'highlight' },
        { label: 'Client ISN', value: String(clientIsn) },
      ]),
    });

    blocks[blocks.length - 1].state = 'picked';
    blocks.push({
      id: 'syn-ack',
      label: `S→C SYN-ACK seq=${serverIsn} ack=${clientIsn + 1}`,
      start: synEnd,
      end: synAckEnd,
      row: 1,
      state: 'active',
    });
    steps.push({
      title: 'Server replies SYN-ACK',
      caption: `Server confirms client's SYN with ack=${clientIsn + 1} and announces its own seq=${serverIsn}.`,
      codeLine: 4,
      scene: snap(synAckEnd, `${synAckEnd}ms`, [
        { label: 'Client', value: 'ESTABLISHED', tone: 'good' },
        { label: 'Server', value: 'SYN-RCVD', tone: 'highlight' },
        { label: 'Server ISN', value: String(serverIsn) },
      ]),
    });

    blocks[blocks.length - 1].state = 'picked';
    blocks.push({
      id: 'ack',
      label: `C→S ACK seq=${clientIsn + 1} ack=${serverIsn + 1}`,
      start: synAckEnd,
      end: ackEnd,
      row: 0,
      state: 'active',
    });
    steps.push({
      title: 'Client sends final ACK',
      caption: `Client enters ESTABLISHED and sends ACK(seq=${clientIsn + 1}, ack=${serverIsn + 1}) to confirm the server's sequence number.`,
      codeLine: 6,
      scene: snap(synAckEnd + Math.round(oneWayMs / 2), `${synAckEnd + Math.round(oneWayMs / 2)}ms`, [
        { label: 'Client', value: 'ESTABLISHED', tone: 'good' },
        { label: 'Server', value: 'SYN-RCVD', tone: 'highlight' },
        { label: 'Ack Sent', value: String(serverIsn + 1) },
      ]),
    });

    blocks[blocks.length - 1].state = 'picked';
    steps.push({
      title: 'Connection established',
      caption: `Server receives the ACK at t=${ackEnd}ms and enters ESTABLISHED. Both sides are ready to send payload bytes.`,
      codeLine: 7,
      scene: snap(ackEnd, `${ackEnd}ms`, [
        { label: 'Client', value: 'ESTABLISHED', tone: 'good' },
        { label: 'Server', value: 'ESTABLISHED', tone: 'good' },
        { label: 'Handshake', value: `${ackEnd}ms`, tone: 'good' },
      ]),
    });

    return {
      steps,
      output: {
        establishedAtMs: ackEnd,
        clientNextSeq: clientIsn + 1,
        serverNextSeq: serverIsn + 1,
        retransmissions: dropFirstSyn ? 1 : 0,
      },
    };
  },
};
