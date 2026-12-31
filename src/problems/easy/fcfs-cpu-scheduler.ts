import type {
  AnimationStep,
  AuxItem,
  LaneBlock,
  LaneScene,
  ProblemDefinition,
} from '../../engine/types';

export interface FcfsJob {
  id: string;
  arrival: number;
  burst: number;
}

export interface FcfsInput {
  jobs: FcfsJob[];
}

export interface FcfsOutput {
  order: string[];
  completionTimes: Record<string, number>;
  avgWait: number;
  totalTime: number;
}

interface FcfsSlot {
  start: number;
  end: number;
  wait: number;
}

const PSEUDOCODE = [
  'sort jobs by (arrival asc, inputOrder asc)',
  'time = 0',
  'for job in sortedJobs:',
  '  if time < job.arrival: time = job.arrival',
  '  start = time; end = start + job.burst',
  '  wait = start - job.arrival',
  '  time = end',
];

export const fcfsCpuScheduler: ProblemDefinition<FcfsInput, FcfsOutput> = {
  slug: 'fcfs-cpu-scheduler',
  title: 'OS First-Come First-Served CPU',
  hook: 'Serve ready jobs strictly in arrival order—simple and starvation-free, until a slow batch task stalls short ones.',
  course: 'operating-systems',
  difficulty: 'easy',
  stageKind: 'lane',
  intuition:
    'Picture a single bakery counter: whoever walks through the door first gets their whole order packed before the next person steps up. ' +
    'FCFS lines processes up by arrival time and runs each one non-preemptively from start to finish. ' +
    'Every job eventually runs, yet placing one heavy batch job ahead of short tasks creates a convoy effect that inflates average wait time.',
  timeComplexity: 'O(n log n)',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'convoy-effect',
      label: 'Convoy Effect (Long First)',
      input: {
        jobs: [
          { id: 'P1', arrival: 0, burst: 7 },
          { id: 'P2', arrival: 1, burst: 2 },
          { id: 'P3', arrival: 2, burst: 1 },
          { id: 'P4', arrival: 3, burst: 2 },
        ],
      },
    },
    {
      id: 'short-first',
      label: 'Short Jobs First (Low Wait)',
      input: {
        jobs: [
          { id: 'P1', arrival: 0, burst: 2 },
          { id: 'P2', arrival: 1, burst: 2 },
          { id: 'P3', arrival: 2, burst: 3 },
          { id: 'P4', arrival: 4, burst: 6 },
        ],
      },
    },
    {
      id: 'idle-gap-tie',
      label: 'CPU Idle Gap & Tie-Break',
      input: {
        jobs: [
          { id: 'P1', arrival: 0, burst: 3 },
          { id: 'P2', arrival: 6, burst: 4 },
          { id: 'P3', arrival: 6, burst: 2 },
        ],
      },
    },
  ],
  generate(input) {
    const sorted = input.jobs
      .map((job, idx) => ({ ...job, idx }))
      .sort((a, b) => a.arrival - b.arrival || a.idx - b.idx);
    const scheduled = new Map<string, FcfsSlot>();
    const completionTimes: Record<string, number> = {};
    const order: string[] = [];
    const steps: AnimationStep[] = [];
    let time = 0;
    let totalWait = 0;

    const buildBlocks = (activeId?: string): LaneBlock[] =>
      sorted.map((job, row): LaneBlock => {
        const slot = scheduled.get(job.id);
        if (slot) {
          return {
            id: job.id,
            label: `${job.id} (${job.burst}ms)`,
            start: slot.start,
            end: slot.end,
            row,
            state: job.id === activeId ? 'active' : 'picked',
          };
        }
        return {
          id: job.id,
          label: `${job.id} (arr ${job.arrival}, b=${job.burst})`,
          start: job.arrival,
          end: job.arrival + job.burst,
          row,
          state: job.arrival <= time ? 'queued' : 'idle',
        };
      });

    const queueLabel = () =>
      sorted
        .filter((j) => !scheduled.has(j.id) && j.arrival <= time)
        .map((j) => j.id)
        .join(' -> ') || 'empty';

    const record = (
      title: string,
      caption: string,
      codeLine: number,
      cursorLabel: string,
      aux: AuxItem[],
      activeId?: string,
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'lane',
          minTime: 0,
          maxTime: 1,
          unitLabel: 'ms',
          cursorTime: time,
          cursorLabel,
          blocks: buildBlocks(activeId),
          aux,
        },
      });
    };

    record(
      'Order Jobs by Arrival Time',
      `Loaded ${sorted.length} processes in arrival order: ${sorted.map((j) => `${j.id}@${j.arrival}`).join(', ')}. Ready at t=0: ${queueLabel()}.`,
      1,
      't=0',
      [
        { label: 'Clock', value: '0ms' },
        { label: 'Ready Queue', value: queueLabel(), tone: 'highlight' },
      ],
    );

    for (const job of sorted) {
      if (time < job.arrival) {
        const prev = time;
        time = job.arrival;
        record(
          `CPU Idle Until t=${time}ms`,
          `No job arrived during ${prev}..${time}ms, so advance the clock until ${job.id} enters the queue.`,
          4,
          `idle->${time}`,
          [
            { label: 'Idle Gap', value: `${prev}–${time}ms`, tone: 'highlight' },
            { label: 'Ready Queue', value: queueLabel() },
          ],
        );
      }

      const start = time;
      const end = start + job.burst;
      const wait = start - job.arrival;
      scheduled.set(job.id, { start, end, wait });
      order.push(job.id);
      totalWait += wait;

      record(
        `Run ${job.id} (${start}–${end}ms)`,
        wait === 0
          ? `${job.id} was at the head of the queue right on arrival, so it starts immediately with 0ms wait.`
          : `${job.id} arrived at ${job.arrival}ms and waited ${wait}ms for earlier jobs to drain. Now it holds the CPU for ${job.burst}ms.`,
        5,
        `t=${start}`,
        [
          { label: 'Running', value: `${job.id} (${start}–${end}ms)`, tone: 'highlight' },
          { label: 'Wait', value: `${wait}ms`, tone: wait > 0 ? 'default' : 'good' },
          { label: 'Queue', value: queueLabel() },
        ],
        job.id,
      );

      time = end;
      completionTimes[job.id] = end;

      record(
        `Finish ${job.id} at t=${time}ms`,
        `${job.id} finishes non-preemptively at ${time}ms (turnaround ${end - job.arrival}ms). Check the ready queue for the next arrival.`,
        7,
        `t=${time}`,
        [
          { label: 'Completed', value: `${job.id} @ ${time}ms`, tone: 'good' },
          { label: 'Ready Queue', value: queueLabel() },
        ],
      );
    }

    const totalTime = Math.max(1, time);
    const avgWait = sorted.length > 0 ? Number((totalWait / sorted.length).toFixed(2)) : 0;

    record(
      'FCFS Schedule Complete',
      `Ran ${order.join(' -> ')} in ${time}ms total with an average wait of ${avgWait}ms.`,
      3,
      `done@${time}`,
      [
        { label: 'Order', value: order.join(' -> '), tone: 'good' },
        { label: 'Avg Wait', value: `${avgWait}ms`, tone: 'good' },
        { label: 'Total Time', value: `${time}ms` },
      ],
    );

    for (const step of steps) {
      (step.scene as LaneScene).maxTime = totalTime;
    }

    return {
      steps,
      output: { order, completionTimes, avgWait, totalTime },
    };
  },
};
