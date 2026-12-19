import type { AnimationStep, AuxItem, LaneBlock, ProblemDefinition } from '../../engine/types';

export interface DhcpServerSpec {
  id: string;
  offeredIp: string;
  netMs: number;
  rejectRequest?: boolean;
}

export interface DhcpDoraInput {
  clientId: string;
  clientMac: string;
  xid: string;
  leaseSec: number;
  servers: DhcpServerSpec[];
}

export interface DhcpDoraOutput {
  outcome: 'ACK' | 'NAK';
  chosenServer: string;
  leasedIp: string | null;
  declinedServers: string[];
  totalMs: number;
}

const PSEUDOCODE = [
  'client broadcasts DHCPDISCOVER (0.0.0.0 -> 255.255.255.255)',
  'servers hold a free IP and send DHCPOFFER',
  'client picks fastest offer and broadcasts DHCPREQUEST',
  'unpicked servers hear REQUEST and return held IP to pool',
  'chosen server verifies lease: send DHCPACK or DHCPNAK',
  'on ACK: client binds IP; on NAK: clear IP and restart',
];

export const dhcpDoraHandshake: ProblemDefinition<DhcpDoraInput, DhcpDoraOutput> = {
  slug: 'dhcp-dora-handshake',
  title: 'DHCP DORA IP Lease Handshake',
  hook: 'Grab a fresh IP lease from cold boot in four steps: Discover, Offer, Request, and Acknowledge.',
  course: 'networks',
  difficulty: 'easy',
  stageKind: 'lane',
  intuition:
    'A newly plugged-in device has no IP address yet, so it shouts a broadcast DHCPDISCOVER asking any server on the subnet for a lease. Even after picking the fastest DHCPOFFER, the client must broadcast its DHCPREQUEST so competing servers know to put their unpicked addresses back in the pool—and the client cannot activate the IP until DHCPACK confirms nobody else took it.',
  timeComplexity: 'O(S) server offers',
  spaceComplexity: 'O(1) lease table entry',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'single-server-lease',
      label: 'Single Server Lease (192.168.1.42)',
      input: {
        clientId: 'C1',
        clientMac: 'AA:11',
        xid: '0x4A',
        leaseSec: 3600,
        servers: [{ id: 'S1', offeredIp: '192.168.1.42', netMs: 6 }],
      },
    },
    {
      id: 'dual-server-race',
      label: 'Competing Servers (2 Offers)',
      input: {
        clientId: 'C1',
        clientMac: 'BB:22',
        xid: '0x7C',
        leaseSec: 7200,
        servers: [
          { id: 'S1', offeredIp: '10.0.0.20', netMs: 4 },
          { id: 'S2', offeredIp: '10.0.0.88', netMs: 8 },
        ],
      },
    },
    {
      id: 'nak-conflict-reset',
      label: 'Lease Conflict (DHCPNAK)',
      input: {
        clientId: 'C1',
        clientMac: 'CC:33',
        xid: '0x9F',
        leaseSec: 1800,
        servers: [{ id: 'S1', offeredIp: '10.0.0.50', netMs: 5, rejectRequest: true }],
      },
    },
  ],
  generate(input) {
    const { clientId, clientMac, xid, leaseSec, servers } = input;
    const sendMs = 4;
    const procMs = 4;
    const bindMs = 4;

    const offerPlan = servers.map((s, idx) => {
      const offerStart = sendMs + s.netMs;
      const offerArrive = offerStart + procMs + s.netMs;
      return { ...s, row: idx + 1, offerStart, offerArrive };
    });
    const sorted = [...offerPlan].sort((a, b) => a.offerArrive - b.offerArrive || a.row - b.row);
    const winner = sorted[0];
    const losers = sorted.slice(1);
    const reqStart = winner.offerArrive;
    const reqEnd = reqStart + sendMs;
    const winnerReqArrive = Math.max(winner.offerArrive, reqEnd + winner.netMs);
    const ackArrive = winnerReqArrive + procMs + winner.netMs;
    const totalMs = ackArrive + bindMs;
    const loserReleases = losers.map((s) => {
      const start = Math.max(s.offerArrive, reqEnd + s.netMs);
      return { server: s, start, end: start + 2 };
    });
    const lastRelEnd = loserReleases.length > 0 ? Math.max(...loserReleases.map((r) => r.end)) : -1;
    const maxTime = Math.max(totalMs, lastRelEnd) + 4;

    const blocks: LaneBlock[] = [];
    const byId = new Map<string, LaneBlock>();
    const steps: AnimationStep[] = [];
    const upsert = (blk: LaneBlock) => {
      const hit = byId.get(blk.id);
      if (hit) Object.assign(hit, blk);
      else { blocks.push(blk); byId.set(blk.id, blk); }
    };
    const pushStep = (title: string, caption: string, codeLine: number, cursorTime: number, aux: AuxItem[]) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'lane', minTime: 0, maxTime, unitLabel: 'ms', cursorTime, cursorLabel: `${cursorTime}ms`,
          blocks: blocks.map((b) => ({ ...b })), aux,
        },
      });
    };

    upsert({ id: 'c-disc', label: `${clientId}: Bcast DISCOVER (${xid})`, start: 0, end: sendMs, row: 0, state: 'active' });
    pushStep('D: Broadcast DHCPDISCOVER',
      `${clientId} (${clientMac}) starts with IP 0.0.0.0 and broadcasts DISCOVER to 255.255.255.255 asking for a lease.`,
      1, sendMs, [{ label: 'Client IP', value: '0.0.0.0' }, { label: 'Phase', value: 'DISCOVER', tone: 'highlight' }]);

    byId.get('c-disc')!.state = 'picked';
    upsert({ id: 'c-wait-o', label: `${clientId}: Wait Offers`, start: sendMs, end: reqStart, row: 0, state: 'queued' });
    for (const s of offerPlan) {
      upsert({ id: `offer-${s.id}`, label: `${s.id}: Offer ${s.offeredIp}`, start: s.offerStart, end: s.offerArrive, row: s.row, state: s.id === winner.id ? 'active' : 'queued' });
    }
    pushStep(`O: ${winner.id} sends first DHCPOFFER`,
      losers.length > 0
        ? `${winner.id} offers ${winner.offeredIp} at ${winner.offerArrive}ms before ${losers.map((l) => l.id).join(', ')}, so ${clientId} picks the fastest reply.`
        : `${winner.id} picks free address ${winner.offeredIp} (${leaseSec}s) and sends DHCPOFFER to ${clientId} at ${winner.offerArrive}ms.`,
      2, winner.offerArrive, [{ label: 'Chosen Offer', value: `${winner.id} (${winner.offeredIp})`, tone: 'good' }, { label: 'Phase', value: 'OFFER', tone: 'highlight' }]);

    byId.get('c-wait-o')!.state = 'picked';
    byId.get(`offer-${winner.id}`)!.state = 'picked';
    upsert({ id: 'c-req', label: `${clientId}: Bcast REQUEST (${winner.id})`, start: reqStart, end: reqEnd, row: 0, state: 'active' });
    pushStep('R: Broadcast DHCPREQUEST',
      `${clientId} broadcasts REQUEST naming server=${winner.id} and IP=${winner.offeredIp} so every server on the LAN hears which offer won.`,
      3, reqEnd, [{ label: 'Selected', value: winner.id }, { label: 'Requested IP', value: winner.offeredIp, tone: 'highlight' }]);

    byId.get('c-req')!.state = 'picked';
    const isNak = Boolean(winner.rejectRequest);
    const emitReleases = () => {
      for (const rel of loserReleases) {
        byId.get(`offer-${rel.server.id}`)!.state = 'conflict';
        upsert({ id: `rel-${rel.server.id}`, label: `${rel.server.id}: Release ${rel.server.offeredIp}`, start: rel.start, end: rel.end, row: rel.server.row, state: 'queued' });
      }
      pushStep(`Unpicked server releases ${losers.map((l) => l.offeredIp).join(', ')}`,
        `${losers.map((l) => l.id).join(', ')} hears siaddr=${winner.id} in the broadcast REQUEST and returns its unused offer to the pool.`,
        4, lastRelEnd, [{ label: 'Declined', value: losers.map((l) => l.id).join(', ') }, { label: 'Status', value: 'IP Reclaimed', tone: 'good' }]);
    };
    const emitAck = () => {
      upsert({ id: 'c-wait-a', label: `${clientId}: Wait ${isNak ? 'Reply' : 'ACK'}`, start: reqEnd, end: ackArrive, row: 0, state: 'queued' });
      upsert({
        id: `ack-${winner.id}`, label: isNak ? `${winner.id}: DHCPNAK (Taken)` : `${winner.id}: ACK ${winner.offeredIp}`,
        start: winnerReqArrive, end: ackArrive, row: winner.row, state: isNak ? 'conflict' : 'active',
      });
      pushStep(isNak ? `A: ${winner.id} rejects with DHCPNAK` : `A: ${winner.id} sends DHCPACK`,
        isNak
          ? `${winner.offeredIp} was claimed before REQUEST arrived, so ${winner.id} sends DHCPNAK instead of committing the lease.`
          : `${winner.id} records the ${leaseSec}s binding for ${clientMac} -> ${winner.offeredIp} and sends DHCPACK at ${ackArrive}ms.`,
        5, ackArrive, [{ label: 'Server Reply', value: isNak ? 'DHCPNAK' : 'DHCPACK', tone: isNak ? 'highlight' : 'good' }, { label: 'Candidate IP', value: winner.offeredIp }]);
    };

    if (loserReleases.length > 0 && lastRelEnd <= ackArrive) { emitReleases(); emitAck(); }
    else { emitAck(); if (loserReleases.length > 0) emitReleases(); }

    byId.get('c-wait-a')!.state = 'picked';
    if (!isNak) byId.get(`ack-${winner.id}`)!.state = 'picked';
    upsert({ id: 'c-bind', label: isNak ? `${clientId}: Reset 0.0.0.0` : `${clientId}: Bind ${winner.offeredIp}`, start: ackArrive, end: totalMs, row: 0, state: isNak ? 'conflict' : 'picked' });
    pushStep(isNak ? 'Client clears address and restarts DORA' : `Lease active: ${winner.offeredIp}`,
      isNak
        ? `Because OFFER alone never activates an IP, ${clientId} discards ${winner.offeredIp} and stays at 0.0.0.0 ready for a fresh DISCOVER.`
        : `${clientId} configures ${winner.offeredIp} on its NIC (${leaseSec}s lease) at ${totalMs}ms.`,
      6, Math.max(totalMs, lastRelEnd), [
        { label: 'Outcome', value: isNak ? 'NAK (Retry)' : 'ACK (Bound)', tone: isNak ? 'highlight' : 'good' },
        { label: 'Client IP', value: isNak ? '0.0.0.0' : winner.offeredIp, tone: isNak ? 'default' : 'good' },
        { label: 'Total Time', value: `${totalMs}ms` },
      ]);

    return {
      steps,
      output: { outcome: isNak ? 'NAK' : 'ACK', chosenServer: winner.id, leasedIp: isNak ? null : winner.offeredIp, declinedServers: losers.map((l) => l.id), totalMs },
    };
  },
};
