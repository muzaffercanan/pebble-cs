import type { AnimationStep, AuxItem, LaneBlock, ProblemDefinition } from '../../engine/types';

export interface LectureSpec {
  id: string;
  label: string;
  start: number;
  end: number;
}

export interface IntervalPartitionInput {
  lectures: LectureSpec[];
}

export interface RoomAssignment {
  id: string;
  room: number;
  start: number;
  end: number;
}

export interface IntervalPartitionOutput {
  minRooms: number;
  assignments: RoomAssignment[];
  rooms: Record<number, string[]>;
}

const PSEUDOCODE = [
  'sort lectures by start time ascending',
  'rooms = minHeap()  // stores (endTime, roomId)',
  'for lec in lectures:',
  '  if rooms not empty and rooms.top().end <= lec.start:',
  '    room = rooms.pop(); assign lec to room',
  '  else: open new room; assign lec to room',
  '  rooms.push((lec.end, room))',
  'return len(rooms)',
];

export const intervalPartitionRooms: ProblemDefinition<IntervalPartitionInput, IntervalPartitionOutput> = {
  slug: 'interval-partition-rooms',
  title: 'Meeting Rooms (Interval Partitioning)',
  hook: 'Sort lectures by start time and reuse whichever classroom empties earliest—only opening a fresh room when every room is busy.',
  course: 'greedy',
  difficulty: 'medium',
  stageKind: 'lane',
  intuition:
    'Sorting by start time is forced here: once lectures march chronologically, any classroom still busy past the next start time blocks every later lecture too, while a free room stays open for reuse. Checking only the earliest-finishing room at the top of a min-heap guarantees you never open an extra room unless all active rooms overlap at that instant—matching the peak overlap depth.',
  timeComplexity: 'O(n log n)',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'campus-lectures',
      label: '6 Campus Lectures (3 Rooms)',
      input: {
        lectures: [
          { id: 'L3', label: 'Algo', start: 2, end: 6 },
          { id: 'L1', label: 'Math', start: 0, end: 3 },
          { id: 'L5', label: 'DB', start: 5, end: 8 },
          { id: 'L2', label: 'OS', start: 1, end: 4 },
          { id: 'L6', label: 'AI', start: 6, end: 10 },
          { id: 'L4', label: 'Net', start: 3, end: 7 },
        ],
      },
    },
    {
      id: 'peak-bottleneck',
      label: 'Peak Overlap Cluster (4 Rooms)',
      input: {
        lectures: [
          { id: 'A', label: 'A', start: 0, end: 5 },
          { id: 'B', label: 'B', start: 1, end: 4 },
          { id: 'C', label: 'C', start: 2, end: 6 },
          { id: 'D', label: 'D', start: 3, end: 8 },
          { id: 'E', label: 'E', start: 4, end: 9 },
          { id: 'F', label: 'F', start: 7, end: 10 },
        ],
      },
    },
    {
      id: 'boundary-reuse',
      label: 'Exact-End Reuse (2 Rooms)',
      input: {
        lectures: [
          { id: 'T1', label: 'T1', start: 0, end: 2 },
          { id: 'T2', label: 'T2', start: 1, end: 3 },
          { id: 'T3', label: 'T3', start: 2, end: 5 },
          { id: 'T4', label: 'T4', start: 3, end: 6 },
          { id: 'T5', label: 'T5', start: 5, end: 8 },
        ],
      },
    },
  ],
  generate(input) {
    const sorted = [...input.lectures].sort(
      (a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id),
    );
    const minTime = Math.min(...sorted.map((l) => l.start));
    const maxTime = Math.max(...sorted.map((l) => l.end));

    const steps: AnimationStep[] = [];
    const assignments: RoomAssignment[] = [];
    const roomEnds: number[] = [];
    const roomMap: Record<number, string[]> = {};
    const assignedRoomById = new Map<string, number>();

    const heapSorted = () =>
      roomEnds
        .map((end, idx) => ({ room: idx + 1, end }))
        .sort((a, b) => a.end - b.end || a.room - b.room);

    const formatHeap = () => {
      const items = heapSorted();
      return items.length > 0 ? items.map((r) => `R${r.room}@${r.end}h`).join(', ') : 'empty';
    };

    const buildBlocks = (activeId: string | null, remainingStartIdx: number): LaneBlock[] => {
      const blocks: LaneBlock[] = [];
      for (let i = 0; i < remainingStartIdx; i++) {
        const lec = sorted[i];
        const rIdx = assignedRoomById.get(lec.id)!;
        blocks.push({
          id: lec.id,
          label: lec.label,
          start: lec.start,
          end: lec.end,
          row: rIdx,
          state: lec.id === activeId ? 'active' : 'picked',
        });
      }
      for (let i = remainingStartIdx; i < sorted.length; i++) {
        const lec = sorted[i];
        blocks.push({
          id: lec.id,
          label: lec.label,
          start: lec.start,
          end: lec.end,
          row: roomEnds.length + (i - remainingStartIdx),
          state: lec.id === activeId ? 'active' : 'queued',
        });
      }
      return blocks;
    };

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      cursorTime: number | undefined,
      cursorLabel: string | undefined,
      blocks: LaneBlock[],
      aux: AuxItem[],
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: { kind: 'lane', minTime, maxTime, unitLabel: 'h', cursorTime, cursorLabel, blocks, aux },
      });
    };

    pushStep(
      `Sort ${sorted.length} lectures by start time`,
      `Line up lectures chronologically (${sorted.map((l) => `${l.label}:${l.start}–${l.end}`).join(', ')}) so we only scan forward in time.`,
      1, minTime, `${minTime}h`,
      sorted.map((l, idx) => ({ id: l.id, label: l.label, start: l.start, end: l.end, row: idx, state: 'idle' })),
      [{ label: 'Rooms Open', value: '0' }, { label: 'Min-Heap', value: 'empty' }],
    );

    for (let i = 0; i < sorted.length; i++) {
      const lec = sorted[i];
      const top = heapSorted()[0];
      const canReuse = top !== undefined && top.end <= lec.start;

      pushStep(
        `Inspect ${lec.label} (${lec.start}–${lec.end}h)`,
        top === undefined
          ? `No rooms exist yet, so ${lec.label} must open Room 1.`
          : canReuse
            ? `Earliest free room is R${top.room} (ends at ${top.end}h <= ${lec.start}h). It empties in time to host ${lec.label}!`
            : `Even earliest-finishing R${top.room} stays busy until ${top.end}h > ${lec.start}h, so all ${roomEnds.length} rooms overlap ${lec.label}.`,
        4, lec.start, `Start ${lec.start}h`, buildBlocks(lec.id, i),
        [
          { label: 'Candidate', value: `${lec.label} (${lec.start}–${lec.end}h)`, tone: 'highlight' },
          { label: 'Heap Top', value: top ? `R${top.room}@${top.end}h` : 'none' },
          { label: 'Rooms Open', value: String(roomEnds.length) },
        ],
      );

      let targetRoomIdx: number;
      if (canReuse) {
        targetRoomIdx = top.room - 1;
        roomEnds[targetRoomIdx] = lec.end;
      } else {
        targetRoomIdx = roomEnds.length;
        roomEnds.push(lec.end);
        roomMap[targetRoomIdx + 1] = [];
      }

      assignedRoomById.set(lec.id, targetRoomIdx);
      roomMap[targetRoomIdx + 1].push(lec.id);
      assignments.push({ id: lec.id, room: targetRoomIdx + 1, start: lec.start, end: lec.end });

      pushStep(
        canReuse ? `Reuse R${targetRoomIdx + 1} for ${lec.label}` : `Open R${targetRoomIdx + 1} for ${lec.label}`,
        canReuse
          ? `Pop R${targetRoomIdx + 1} from the heap, place ${lec.label} onto row ${targetRoomIdx + 1}, and push updated end ${lec.end}h.`
          : `Open new classroom R${targetRoomIdx + 1} for ${lec.label} and push R${targetRoomIdx + 1}@${lec.end}h into the min-heap.`,
        canReuse ? 5 : 6, lec.end, `R${targetRoomIdx + 1} @ ${lec.end}h`, buildBlocks(lec.id, i + 1),
        [
          { label: canReuse ? 'Reused' : 'Opened', value: `R${targetRoomIdx + 1}`, tone: 'good' },
          { label: 'Min-Heap', value: formatHeap(), tone: 'highlight' },
          { label: 'Rooms Open', value: String(roomEnds.length) },
        ],
      );
    }

    const summary = Object.entries(roomMap)
      .map(([r, ids]) => `R${r}:[${ids.join(',')}]`)
      .join(' ');
    pushStep(
      `Partition complete — ${roomEnds.length} rooms needed`,
      `Scheduled all ${sorted.length} lectures across ${roomEnds.length} classrooms without overlap (${summary}).`,
      8, maxTime, `Done ${maxTime}h`, buildBlocks(null, sorted.length),
      [
        { label: 'Min Rooms', value: String(roomEnds.length), tone: 'good' },
        { label: 'Schedule', value: summary, tone: 'highlight' },
      ],
    );

    return { steps, output: { minRooms: roomEnds.length, assignments, rooms: roomMap } };
  },
};
