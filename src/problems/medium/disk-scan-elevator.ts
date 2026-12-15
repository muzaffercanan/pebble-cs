import type { AnimationStep, AuxItem, LaneBlock, ProblemDefinition } from '../../engine/types';

export interface DiskScanInput {
  head: number;
  maxTrack: number;
  direction: 'up' | 'down';
  requests: number[];
}

export interface DiskScanOutput {
  order: number[];
  totalSeek: number;
  reverseTrack: number | null;
}

interface SeekLeg {
  id: string;
  from: number;
  to: number;
  start: number;
  end: number;
  row: number;
  isEdgeBounce: boolean;
}

const PSEUDOCODE = [
  'split requests at head into up (>= head) and down (< head)',
  'sort up ascending, down descending',
  'while current-direction queue is non-empty:',
  '  sweep head to next cylinder and serve request',
  'if opposite queue is non-empty:',
  '  travel to disk boundary (maxTrack or 0) and flip direction',
  '  serve remaining requests in opposite queue',
];

export const diskScanElevator: ProblemDefinition<DiskScanInput, DiskScanOutput> = {
  slug: 'disk-scan-elevator',
  title: 'OS SCAN Elevator Disk Arm',
  hook: 'Sweep the disk arm smoothly from one end to the other, serving every queued cylinder in its path before reversing.',
  course: 'operating-systems',
  difficulty: 'medium',
  stageKind: 'lane',
  intuition:
    'Like a building elevator, the SCAN disk arm refuses to zigzag back and forth on every request. It sweeps steadily in one direction, picks up every pending cylinder along the way, touches the outer disk edge if anything waits behind it, and then reverses. This keeps head motion predictable and prevents distant tracks from starving.',
  timeComplexity: 'O(n log n)',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'up-sweep',
      label: 'Sweep Up → Edge 199 → Down',
      input: { head: 55, maxTrack: 199, direction: 'up', requests: [20, 45, 90, 130, 175] },
    },
    {
      id: 'down-sweep',
      label: 'Sweep Down → Edge 0 → Up',
      input: { head: 120, maxTrack: 199, direction: 'down', requests: [25, 65, 95, 155, 185] },
    },
    {
      id: 'edge-request',
      label: 'Request at Edge 199',
      input: { head: 100, maxTrack: 199, direction: 'up', requests: [15, 50, 140, 199] },
    },
  ],
  generate(input) {
    const { head, maxTrack, direction, requests } = input;
    const up = requests.filter((r) => r >= head).sort((a, b) => a - b);
    const down = requests.filter((r) => r < head).sort((a, b) => b - a);
    const firstQ = direction === 'up' ? up : down;
    const secondQ = direction === 'up' ? down : up;
    const edge = direction === 'up' ? maxTrack : 0;
    const arrow1 = direction === 'up' ? '↑' : '↓';
    const arrow2 = direction === 'up' ? '↓' : '↑';

    const legs: SeekLeg[] = [];
    const order: number[] = [];
    let cur = head;
    let elapsed = 0;

    for (const cyl of firstQ) {
      order.push(cyl);
      const dist = Math.abs(cyl - cur);
      if (dist > 0) {
        legs.push({ id: `p1-${cyl}-${legs.length}`, from: cur, to: cyl, start: elapsed, end: elapsed + dist, row: 0, isEdgeBounce: false });
        elapsed += dist;
      }
      cur = cyl;
    }

    let reverseTrack: number | null = null;
    if (secondQ.length > 0) {
      reverseTrack = edge;
      const edgeDist = Math.abs(edge - cur);
      if (edgeDist > 0) {
        legs.push({ id: `edge-${edge}`, from: cur, to: edge, start: elapsed, end: elapsed + edgeDist, row: 0, isEdgeBounce: true });
        elapsed += edgeDist;
        cur = edge;
      }
    }
    const pass1End = elapsed;

    for (const cyl of secondQ) {
      order.push(cyl);
      const dist = Math.abs(cyl - cur);
      if (dist > 0) {
        legs.push({ id: `p2-${cyl}-${legs.length}`, from: cur, to: cyl, start: elapsed, end: elapsed + dist, row: 1, isEdgeBounce: false });
        elapsed += dist;
      }
      cur = cyl;
    }

    const totalSeek = elapsed;
    const maxTime = Math.max(1, totalSeek);
    const steps: AnimationStep[] = [];

    const makePlaceholders = (doneCount: number): LaneBlock[] => {
      const donePass1 = legs.slice(0, doneCount).filter((l) => l.row === 0);
      const donePass2 = legs.slice(0, doneCount).filter((l) => l.row === 1);
      const p1Tail = donePass1.length > 0 ? donePass1[donePass1.length - 1].end : 0;
      const p2Tail = donePass2.length > 0 ? donePass2[donePass2.length - 1].end : pass1End;
      const out: LaneBlock[] = [];
      if (p1Tail < pass1End) {
        const edgeTag = reverseTrack !== null && !firstQ.includes(edge) ? ` → edge ${edge}` : '';
        out.push({ id: 'q-pass1', label: `Pass 1 ${arrow1}: [${firstQ.join(', ')}]${edgeTag}`, start: p1Tail, end: pass1End, row: 0, state: 'idle' });
      }
      if (p2Tail < totalSeek) {
        out.push({ id: 'q-pass2', label: `Pass 2 ${arrow2}: [${secondQ.join(', ')}]`, start: p2Tail, end: totalSeek, row: 1, state: 'idle' });
      }
      return out;
    };

    const buildBlocks = (activeIdx: number | null, settledCount: number): LaneBlock[] => {
      const realized: LaneBlock[] = legs.slice(0, settledCount).map((leg, i) => ({
        id: leg.id,
        label: leg.isEdgeBounce ? `${leg.from}→${leg.to} (edge)` : `${leg.from}→${leg.to} (+${leg.end - leg.start})`,
        start: leg.start,
        end: leg.end,
        row: leg.row,
        state: i === activeIdx ? 'active' : leg.isEdgeBounce ? 'queued' : 'picked',
      }));
      return [...realized, ...makePlaceholders(settledCount)];
    };

    const pushStep = (title: string, caption: string, codeLine: number, cursorTime: number, headPos: number, activeIdx: number | null, count: number, aux: AuxItem[]) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'lane',
          minTime: 0,
          maxTime,
          unitLabel: ' trk',
          cursorTime,
          cursorLabel: `Head @ ${headPos}`,
          blocks: buildBlocks(activeIdx, count),
          aux,
        },
      });
    };

    pushStep(
      `Split queue around head ${head} (${direction})`,
      `Arm starts at cylinder ${head} moving ${direction}. Pass 1 ${arrow1} queues [${firstQ.join(', ') || 'none'}]; Pass 2 ${arrow2} queues [${secondQ.join(', ') || 'none'}].`,
      1, 0, head, null, 0,
      [{ label: 'Head', value: `Cyl ${head}`, tone: 'highlight' }, { label: 'Direction', value: direction.toUpperCase() }, { label: 'Seek', value: '0 trk' }],
    );

    legs.forEach((leg, idx) => {
      const dist = leg.end - leg.start;
      const isSecondPass = leg.row === 1;
      const title = leg.isEdgeBounce
        ? `Bounce off edge cylinder ${leg.to}`
        : `Serve cylinder ${leg.to} (+${dist} trk)`;
      const caption = leg.isEdgeBounce
        ? `No more requests ${direction === 'up' ? 'above' : 'below'} ${leg.from}. Arm travels ${dist} tracks to disk boundary ${leg.to} and reverses ${arrow2}.`
        : isSecondPass
          ? `Sweeping ${arrow2} on return pass: head moves ${leg.from} → ${leg.to} (+${dist} tracks), cumulative seek ${leg.end}.`
          : `Sweeping ${arrow1} on initial pass: head moves ${leg.from} → ${leg.to} (+${dist} tracks), cumulative seek ${leg.end}.`;
      pushStep(
        title,
        caption,
        leg.isEdgeBounce ? 6 : isSecondPass ? 7 : 4,
        leg.end,
        leg.to,
        idx,
        idx + 1,
        [
          { label: 'Leg', value: `${leg.from} → ${leg.to} (${dist})`, tone: 'highlight' },
          { label: 'Direction', value: leg.row === 0 && !leg.isEdgeBounce ? arrow1 : arrow2 },
          { label: 'Seek', value: `${leg.end} trk` },
        ],
      );
    });

    pushStep(
      `SCAN complete — ${totalSeek} tracks traveled`,
      `Served all ${order.length} requests in order ${order.join(' → ')} with ${totalSeek} total cylinder steps.`,
      7, totalSeek, cur, null, legs.length,
      [{ label: 'Order', value: order.join(' → '), tone: 'good' }, { label: 'Total Seek', value: `${totalSeek} trk`, tone: 'good' }],
    );

    return { steps, output: { order, totalSeek, reverseTrack } };
  },
};
