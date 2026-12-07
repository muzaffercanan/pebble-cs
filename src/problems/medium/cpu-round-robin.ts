import type { AnimationStep, LaneBlock, ProblemDefinition } from '../../engine/types';

export interface ProcessSpec {
  id: string;
  arrival: number;
  burst: number;
}

export interface RoundRobinInput {
  quantum: number;
  processes: ProcessSpec[];
}

export interface CpuSlice {
  id: string;
  start: number;
  end: number;
}

export interface RoundRobinOutput {
  slices: CpuSlice[];
  completionTimes: Record<string, number>;
}

export const cpuRoundRobin: ProblemDefinition<RoundRobinInput, RoundRobinOutput> = {
  slug: 'cpu-round-robin',
  title: 'OS Round-Robin CPU Scheduler',
  hook: 'Give each waiting process one fixed time slice, then rotate it to the back of the queue.',
  course: 'operating-systems',
  difficulty: 'medium',
  stageKind: 'lane',
  intuition:
    'If a long job hogs the CPU from start to finish, short interactive tasks stall behind it. Capping each turn at a fixed quantum keeps response times fair while letting every ready process advance in rotation.',
  timeComplexity: 'O(totalBurst / quantum)',
  spaceComplexity: 'O(n)',
  pseudocode: [
    'push arrived processes into readyQueue',
    'while readyQueue is not empty or processes remain:',
    '  proc = readyQueue.popFront()',
    '  runSlice = min(proc.remaining, quantum)',
    '  advance clock by runSlice; enqueue newly arrived',
    '  if proc.remaining > 0: readyQueue.pushBack(proc)',
    '  else: record proc completion time',
  ],
  presets: [
    {
      id: 'classic-q2',
      label: 'Quantum = 2ms',
      input: {
        quantum: 2,
        processes: [
          { id: 'P1', arrival: 0, burst: 5 },
          { id: 'P2', arrival: 1, burst: 3 },
          { id: 'P3', arrival: 2, burst: 2 },
        ],
      },
    },
    {
      id: 'convoy-fix',
      label: 'Long + Short (Q=3ms)',
      input: {
        quantum: 3,
        processes: [
          { id: 'P1', arrival: 0, burst: 8 },
          { id: 'P2', arrival: 0, burst: 2 },
          { id: 'P3', arrival: 0, burst: 3 },
        ],
      },
    },
    {
      id: 'tight-q4',
      label: 'Staggered (Q=4ms)',
      input: {
        quantum: 4,
        processes: [
          { id: 'P1', arrival: 0, burst: 6 },
          { id: 'P2', arrival: 1, burst: 4 },
          { id: 'P3', arrival: 3, burst: 2 },
          { id: 'P4', arrival: 5, burst: 3 },
        ],
      },
    },
  ],
  generate(input) {
    const { quantum, processes } = input;
    const rowById = new Map(processes.map((p, idx) => [p.id, idx]));
    const remaining = new Map(processes.map((p) => [p.id, p.burst]));
    const completionTimes: Record<string, number> = {};
    const finished = new Set<string>();
    const pending = [...processes].sort(
      (a, b) => a.arrival - b.arrival || (rowById.get(a.id) ?? 0) - (rowById.get(b.id) ?? 0),
    );

    const minTime = pending.length > 0 ? pending[0].arrival : 0;
    const totalBurst = processes.reduce((sum, p) => sum + p.burst, 0);
    const maxTime = Math.max(minTime + totalBurst, ...processes.map((p) => p.arrival + p.burst));

    const readyQueue: string[] = [];
    const slices: CpuSlice[] = [];
    const steps: AnimationStep[] = [];
    let time = minTime;
    let nextIdx = 0;

    const enqueueArrivals = (upTo: number) => {
      while (nextIdx < pending.length && pending[nextIdx].arrival <= upTo) {
        readyQueue.push(pending[nextIdx].id);
        nextIdx += 1;
      }
    };

    const buildSliceBlocks = (activeSliceIdx?: number): LaneBlock[] =>
      slices.map((s, idx) => ({
        id: `${s.id}-${idx}`,
        label: s.id,
        start: s.start,
        end: s.end,
        row: rowById.get(s.id) ?? 0,
        state:
          idx === activeSliceIdx
            ? 'active'
            : finished.has(s.id)
              ? 'picked'
              : 'queued',
      }));

    enqueueArrivals(time);

    steps.push({
      title: `Seed ready queue at ${time}ms (Q = ${quantum}ms)`,
      caption: `Processes show their requested CPU bursts before scheduling begins. Ready at ${time}ms: ${readyQueue.join(', ')}.`,
      codeLine: 1,
      scene: {
        kind: 'lane',
        minTime,
        maxTime,
        unitLabel: 'ms',
        cursorTime: time,
        cursorLabel: `${time}ms`,
        blocks: processes.map((p, idx) => ({
          id: `init-${p.id}`,
          label: `${p.id} (${p.burst}ms)`,
          start: p.arrival,
          end: p.arrival + p.burst,
          row: idx,
          state: readyQueue.includes(p.id) ? 'queued' : 'idle',
        })),
        aux: [
          { label: 'Quantum', value: `${quantum}ms` },
          { label: 'Ready Queue', value: readyQueue.join(' -> ') || 'Empty', tone: 'highlight' },
        ],
      },
    });

    while (readyQueue.length > 0 || nextIdx < pending.length) {
      if (readyQueue.length === 0) {
        time = pending[nextIdx].arrival;
        enqueueArrivals(time);
      }

      const id = readyQueue.shift()!;
      const remBefore = remaining.get(id) ?? 0;
      const runFor = Math.min(remBefore, quantum);
      const start = time;
      const end = time + runFor;
      const remAfter = remBefore - runFor;

      remaining.set(id, remAfter);
      time = end;
      enqueueArrivals(time);

      slices.push({ id, start, end });
      const activeIdx = slices.length - 1;

      steps.push({
        title: `Run ${id} for ${runFor}ms (${start}–${end}ms)`,
        caption:
          remAfter === 0
            ? `${id} only needed ${runFor}ms, so it finishes within the ${quantum}ms quantum instead of burning the rest of the slice.`
            : `${id} uses a full ${quantum}ms slice (${remBefore}ms -> ${remAfter}ms left) before yielding the CPU.`,
        codeLine: 4,
        scene: {
          kind: 'lane',
          minTime,
          maxTime,
          unitLabel: 'ms',
          cursorTime: time,
          cursorLabel: `${time}ms`,
          blocks: buildSliceBlocks(activeIdx),
          aux: [
            { label: 'Running', value: `${id} (${start}–${end}ms)`, tone: 'highlight' },
            { label: 'Queue', value: readyQueue.join(' -> ') || 'Empty' },
          ],
        },
      });

      if (remAfter > 0) {
        readyQueue.push(id);
        steps.push({
          title: `Preempt ${id} back to queue (${remAfter}ms left)`,
          caption: `${id} still has ${remAfter}ms remaining, so the scheduler moves it to the tail of the ready queue so waiting tasks get a turn.`,
          codeLine: 6,
          scene: {
            kind: 'lane',
            minTime,
            maxTime,
            unitLabel: 'ms',
            cursorTime: time,
            cursorLabel: `${time}ms`,
            blocks: buildSliceBlocks(),
            aux: [
              { label: 'Clock', value: `${time}ms` },
              { label: 'Ready Queue', value: readyQueue.join(' -> '), tone: 'highlight' },
            ],
          },
        });
      } else {
        finished.add(id);
        completionTimes[id] = time;
        steps.push({
          title: `${id} finished at ${time}ms`,
          caption: `Zero burst time left for ${id}. Mark it complete and pull the next ready task from the front of the queue.`,
          codeLine: 7,
          scene: {
            kind: 'lane',
            minTime,
            maxTime,
            unitLabel: 'ms',
            cursorTime: time,
            cursorLabel: `${time}ms`,
            blocks: buildSliceBlocks(),
            aux: [
              { label: 'Completed', value: `${id} @ ${time}ms`, tone: 'good' },
              { label: 'Ready Queue', value: readyQueue.join(' -> ') || 'Empty' },
            ],
          },
        });
      }
    }

    const avgTurnaround =
      processes.reduce((sum, p) => sum + ((completionTimes[p.id] ?? 0) - p.arrival), 0) /
      Math.max(1, processes.length);

    steps.push({
      title: `All ${processes.length} processes finished by ${time}ms`,
      caption: `Round-Robin rotated ${slices.length} slices across ${processes.length} processes with an average turnaround of ${avgTurnaround.toFixed(1)}ms.`,
      codeLine: 2,
      scene: {
        kind: 'lane',
        minTime,
        maxTime,
        unitLabel: 'ms',
        cursorTime: time,
        cursorLabel: `Done ${time}ms`,
        blocks: buildSliceBlocks(),
        aux: [
          { label: 'Slices', value: String(slices.length), tone: 'good' },
          { label: 'Avg Turnaround', value: `${avgTurnaround.toFixed(1)}ms`, tone: 'highlight' },
        ],
      },
    });

    return {
      steps,
      output: { slices, completionTimes },
    };
  },
};
