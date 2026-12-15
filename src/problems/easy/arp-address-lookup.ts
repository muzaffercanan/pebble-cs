import type { AnimationStep, AuxItem, LaneBlock, ProblemDefinition } from '../../engine/types';

export interface ArpHost {
  id: string;
  ip: string;
  mac: string;
}

export interface ArpLookupInput {
  senderId: string;
  senderIp: string;
  senderMac: string;
  targetIp: string;
  cachedMac?: string;
  peers: ArpHost[];
  hopMs: number;
  timeoutMs?: number;
}

export interface ArpLookupOutput {
  resolvedMac: string | null;
  cacheHit: boolean;
  broadcasts: number;
  totalMs: number;
}

const PSEUDOCODE = [
  'check sender ARP table for targetIp',
  'if hit: send unicast frame straight to cachedMac',
  'else: broadcast ARP Request to FF:FF:FF:FF:FF:FF',
  'every LAN host checks whether targetIp == host.ip',
  'owner caches sender and sends unicast ARP Reply',
  'sender saves (targetIp -> mac) and sends packet',
  'if timer expires with no reply: drop packet',
];

export const arpAddressLookup: ProblemDefinition<ArpLookupInput, ArpLookupOutput> = {
  slug: 'arp-address-lookup',
  title: 'ARP Request & Reply Broadcast',
  hook: 'Turn a local IP address into a hardware MAC address using a LAN broadcast request and a direct unicast reply.',
  course: 'networks',
  difficulty: 'easy',
  stageKind: 'lane',
  intuition:
    'Switches forward Ethernet frames by hardware MAC address, not by IP. When a host does not know the MAC for an IP on its subnet, it shouts a broadcast ARP Request to every port on the switch. Non-matching hosts drop the frame, while only the true owner answers with a direct unicast ARP Reply.',
  timeComplexity: 'O(n) hosts inspected on miss',
  spaceComplexity: 'O(n) ARP table entries',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'lan-broadcast',
      label: 'Cold Cache LAN Lookup (3 peers)',
      input: {
        senderId: 'H1',
        senderIp: '10.0.0.1',
        senderMac: 'AA:01',
        targetIp: '10.0.0.4',
        peers: [
          { id: 'H2', ip: '10.0.0.2', mac: 'BB:02' },
          { id: 'H3', ip: '10.0.0.3', mac: 'CC:03' },
          { id: 'H4', ip: '10.0.0.4', mac: 'DD:04' },
        ],
        hopMs: 6,
      },
    },
    {
      id: 'warm-cache',
      label: 'Warm ARP Cache Hit',
      input: {
        senderId: 'H1',
        senderIp: '10.0.0.1',
        senderMac: 'AA:01',
        targetIp: '10.0.0.2',
        cachedMac: 'BB:02',
        peers: [
          { id: 'H2', ip: '10.0.0.2', mac: 'BB:02' },
          { id: 'H3', ip: '10.0.0.3', mac: 'CC:03' },
          { id: 'H4', ip: '10.0.0.4', mac: 'DD:04' },
        ],
        hopMs: 6,
      },
    },
    {
      id: 'host-offline',
      label: 'Offline Host (ARP Timeout)',
      input: {
        senderId: 'H1',
        senderIp: '10.0.0.1',
        senderMac: 'AA:01',
        targetIp: '10.0.0.99',
        peers: [
          { id: 'H2', ip: '10.0.0.2', mac: 'BB:02' },
          { id: 'H3', ip: '10.0.0.3', mac: 'CC:03' },
        ],
        hopMs: 5,
        timeoutMs: 10,
      },
    },
  ],
  generate(input) {
    const { senderId, senderIp, senderMac, targetIp, cachedMac, peers, hopMs } = input;
    const checkMs = 4;
    const inspectMs = 4;
    const sendMs = 5;
    const timeoutMs = input.timeoutMs ?? 10;
    const ownerIdx = peers.findIndex((p) => p.ip === targetIp);
    const owner = ownerIdx >= 0 ? peers[ownerIdx] : null;
    const totalMs = cachedMac
      ? checkMs + hopMs + inspectMs
      : owner
        ? checkMs + hopMs + inspectMs + hopMs + sendMs
        : checkMs + hopMs + inspectMs + timeoutMs;
    const maxTime = totalMs + (cachedMac ? 4 : owner ? 5 : 4);

    const blocks: LaneBlock[] = [];
    const steps: AnimationStep[] = [];
    const pushStep = (title: string, caption: string, codeLine: number, cursorTime: number, aux: AuxItem[]) => {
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

    if (cachedMac) {
      blocks.push({ id: 'hit', label: `${senderId}: Cache HIT (${cachedMac})`, start: 0, end: checkMs, row: 0, state: 'active' });
      pushStep(`${senderId} finds ${targetIp} in local ARP cache`,
        `${senderId} already stores ${targetIp} -> ${cachedMac}, so no LAN broadcast is needed.`, 1, checkMs,
        [{ label: 'Target IP', value: targetIp }, { label: 'ARP Cache', value: `HIT (${cachedMac})`, tone: 'good' }]);

      blocks[0].state = 'picked';
      const frameEnd = checkMs + hopMs;
      const targetRow = ownerIdx >= 0 ? ownerIdx + 2 : 2;
      blocks.push({ id: 'data', label: `${senderId}→${owner?.id ?? targetIp}: Unicast`, start: checkMs, end: frameEnd, row: 1, state: 'active' });
      pushStep(`Send unicast frame straight to ${cachedMac}`,
        `The switch forwards the Ethernet frame directly to port ${cachedMac} without waking other hosts.`, 2, frameEnd,
        [{ label: 'Dest MAC', value: cachedMac, tone: 'good' }, { label: 'Broadcasts', value: '0', tone: 'good' }]);

      blocks[1].state = 'picked';
      blocks.push({ id: 'recv', label: `${owner?.id ?? targetIp}: Frame Recv`, start: frameEnd, end: totalMs, row: targetRow, state: 'picked' });
      pushStep('Packet delivered with zero ARP traffic',
        `${owner?.id ?? targetIp} receives the frame at ${totalMs}ms. Cache hits save broadcast bandwidth across the subnet.`, 2, totalMs,
        [{ label: 'Resolved MAC', value: cachedMac, tone: 'good' }, { label: 'Total Time', value: `${totalMs}ms`, tone: 'good' }]);

      return { steps, output: { resolvedMac: cachedMac, cacheHit: true, broadcasts: 0, totalMs } };
    }

    blocks.push({ id: 'miss', label: `${senderId}: ARP MISS`, start: 0, end: checkMs, row: 0, state: 'conflict' });
    pushStep(`ARP cache miss for ${targetIp}`,
      `${senderId} (${senderIp}) checks its local ARP table for ${targetIp}, finds no MAC entry, and must ask the subnet.`, 1, checkMs,
      [{ label: 'Target IP', value: targetIp, tone: 'highlight' }, { label: 'ARP Cache', value: 'MISS' }]);

    const bcastEnd = checkMs + hopMs;
    blocks.push({ id: 'bcast', label: `Bcast: Who has ${targetIp}?`, start: checkMs, end: bcastEnd, row: 1, state: 'active' });
    pushStep('Broadcast ARP Request to FF:FF:FF:FF:FF:FF',
      `${senderId} sends an Ethernet broadcast asking "Who has ${targetIp}? Tell ${senderIp} (${senderMac})."`, 3, bcastEnd,
      [{ label: 'Dest MAC', value: 'FF:FF:FF:FF:FF:FF', tone: 'highlight' }, { label: 'Broadcasts', value: '1' }]);

    blocks[1].state = 'picked';
    const inspectEnd = bcastEnd + inspectMs;
    peers.forEach((peer, idx) => {
      const match = peer.ip === targetIp;
      blocks.push({
        id: `inspect-${peer.id}`,
        label: match ? `${peer.id} (${peer.ip}): Match!` : `${peer.id} (${peer.ip}): Ignore`,
        start: bcastEnd,
        end: inspectEnd,
        row: idx + 2,
        state: match ? 'active' : 'conflict',
      });
    });
    pushStep('Every peer inspects the target IP',
      owner
        ? `Switch floods the frame to all ${peers.length} ports. Non-owners drop it; ${owner.id} recognizes ${targetIp} as its own IP.`
        : `Switch floods the frame to all ${peers.length} peers, and every host ignores it because none owns ${targetIp}.`,
      4, inspectEnd, [
        { label: 'Owner', value: owner ? `${owner.id} (${owner.mac})` : 'none found', tone: owner ? 'good' : 'highlight' },
        { label: 'Dropped By', value: String(owner ? peers.length - 1 : peers.length) },
      ]);

    if (!owner) {
      blocks.push({ id: 'timeout', label: `${senderId}: ARP Timeout (drop)`, start: inspectEnd, end: totalMs, row: 0, state: 'conflict' });
      pushStep(`ARP timer expires — ${targetIp} unreachable`,
        `No host answers before ${totalMs}ms. ${senderId} leaves its cache empty and drops the queued packet.`, 7, totalMs,
        [{ label: 'Resolved MAC', value: 'null (timeout)', tone: 'highlight' }, { label: 'Total Time', value: `${totalMs}ms` }]);
      return { steps, output: { resolvedMac: null, cacheHit: false, broadcasts: 1, totalMs } };
    }

    const ownerInspect = blocks.find((b) => b.id === `inspect-${owner.id}`);
    if (ownerInspect) ownerInspect.state = 'picked';
    const replyEnd = inspectEnd + hopMs;
    blocks.push({ id: 'reply', label: `${owner.id}→${senderId} Unicast ${owner.mac}`, start: inspectEnd, end: replyEnd, row: 1, state: 'active' });
    pushStep(`${owner.id} sends unicast ARP Reply`,
      `${owner.id} caches ${senderIp} -> ${senderMac} and sends a direct unicast reply claiming ${targetIp} is at ${owner.mac}.`, 5, replyEnd,
      [{ label: 'Reply Mode', value: 'Unicast', tone: 'good' }, { label: 'Offered MAC', value: owner.mac, tone: 'highlight' }]);

    blocks[blocks.length - 1].state = 'picked';
    blocks.push({ id: 'cache-send', label: `${senderId}: Save ${owner.mac} + Send`, start: replyEnd, end: totalMs, row: 0, state: 'picked' });
    pushStep(`Cache ${owner.mac} and transmit packet`,
      `${senderId} stores ${targetIp} -> ${owner.mac} in its ARP table and sends the waiting packet at ${totalMs}ms.`, 6, totalMs, [
        { label: 'Resolved MAC', value: owner.mac, tone: 'good' },
        { label: 'Broadcasts', value: '1' },
        { label: 'Total Time', value: `${totalMs}ms`, tone: 'good' },
      ]);

    return { steps, output: { resolvedMac: owner.mac, cacheHit: false, broadcasts: 1, totalMs } };
  },
};
