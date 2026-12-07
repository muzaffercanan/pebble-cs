import type {
  AnimationStep,
  AuxItem,
  LaneBlock,
  LaneBlockState,
  ProblemDefinition,
} from '../../engine/types';

export interface SjfJob {
  id: string;
  arrival: number;
  burst: number;
}

export interface SjfInput {
  jobs: SjfJob[];
}

export interface SjfOutput {
  order: string[];
  avgWait: number;
  totalTime: number;
}

interface ScheduledSlot {
  start: number;
  end: number;
  wait: number;
}

const PSEUDOCODE = [
  'time = 0, completed = []',
  'while unfinished jobs remain:',
  '  ready = jobs with arrival <= time',
  '  if ready is empty: time = next arrival',
  '  pick job in ready with shortest burst',
  '  run job from time to time + burst',
  '  wait = start - arrival; time += burst',
];

function computeTotalTime(jobs: SjfJob[]): number {
  const remaining = jobs.map((j) => ({ ...j }));
  let time = 0;
  while (remaining.length > 0) {
    const ready = remaining.filter((j) => j.arrival <= time);
    if (ready.length === 0) {
      time = Math.min(...remaining.map((j) => j.arrival));
      continue;
    }
    ready.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival);
    const next = ready[0];
    time += next.burst;
    const idx = remaining.findIndex((j) => j.id === next.id);
    remaining.splice(idx, 1);
  }
  return Math.max(time, 1);
}

export const sjfCpuScheduler: ProblemDefinition<SjfInput, SjfOutput> = {
  slug: 'sjf-cpu-scheduler',
  title: 'OS Shortest-Job-First Scheduler',
  hook: 'Always hand the CPU to the ready process with the shortest burst time to minimize average waiting time.',
  course: 'operating-systems',
  difficulty: 'medium',
  stageKind: 'lane',
  intuition:
    'Think of a single checkout lane where one shopper with a full cart stalls three people holding a single milk carton. ' +
    'By letting the shortest waiting job run next, every job behind it finishes sooner and total waiting time drops. ' +
    'Because this version is non-preemptive, once a process gets the CPU it runs to completion before the scheduler picks again.',
  timeComplexity: 'O(n^2)',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'mixed',
      label: 'Mixed arrivals (4 jobs)',
      input: {
        jobs: [
          { id: 'P1', arrival: 0, burst: 6 },
          { id: 'P2', arrival: 1, burst: 2 },
          { id: 'P3', arrival: 2, burst: 4 },
          { id: 'P4', arrival: 3, burst: 1 },
        ],
      },
    },
    {
      id: 'batch',
      label: 'Same-time batch (4 jobs)',
      input: {
        jobs: [
          { id: 'P1', arrival: 0, burst: 7 },
          { id: 'P2', arrival: 0, burst: 2 },
          { id: 'P3', arrival: 0, burst: 5 },
          { id: 'P4', arrival: 0, burst: 3 },
        ],
      },
    },
    {
      id: 'idle-gap',
      label: 'CPU idle gap (3 jobs)',
      input: {
        jobs: [
          { id: 'P1', arrival: 0, burst: 2 },
          { id: 'P2', arrival: 5, burst: 4 },
          { id: 'P3', arrival: 5, burst: 1 },
        ],
      },
    },
  ],
  generate(input) {
    const jobs = input.jobs;
    const maxTime = computeTotalTime(jobs);
    const scheduled = new Map<string, ScheduledSlot>();
    const order: string[] = [];
    const steps: AnimationStep[] = [];
    let time = 0;
    let totalWait = 0;

    function buildBlocks(activeId?: string): LaneBlock[] {
      return jobs.map((job, row): LaneBlock => {
        const slot = scheduled.get(job.id);
        if (slot) {
          const state: LaneBlockState = job.id === activeId ? 'active' : 'picked';
          return {
            id: job.id,
            label: `${job.id} (${job.burst}ms)`,
            start: slot.start,
            end: slot.end,
            row,
            state,
          };
        }
        const isReady = job.arrival <= time;
        return {
          id: job.id,
          label: `${job.id} (arr ${job.arrival}, b=${job.burst})`,
          start: job.arrival,
          end: job.arrival + job.burst,
          row,
          state: isReady ? 'queued' : 'idle',
        };
      });
    }

    function buildAux(readyIds: string[]): AuxItem[] {
      const avg = order.length > 0 ? (totalWait / order.length).toFixed(2) : '0.00';
      return [
        { label: 'Clock', value: `${time}ms` },
        { label: 'Ready', value: readyIds.length > 0 ? readyIds.join(', ') : 'none' },
        { label: 'Avg Wait', value: `${avg}ms`, tone: order.length === jobs.length ? 'good' : 'default' },
      ];
    }

    steps.push({
      title: 'Initialize SJF scheduler',
      caption: `Loaded ${jobs.length} processes. Each bar starts at its arrival time with width equal to its CPU burst.`,
      codeLine: 1,
      scene: {
        kind: 'lane',
        minTime: 0,
        maxTime,
        unitLabel: 'ms',
        cursorTime: 0,
        cursorLabel: 't=0',
        blocks: buildBlocks(),
        aux: buildAux(jobs.filter((j) => j.arrival <= 0).map((j) => j.id)),
      },
    });

    while (scheduled.size < jobs.length) {
      const remaining = jobs.filter((j) => !scheduled.has(j.id));
      const ready = remaining.filter((j) => j.arrival <= time);

      if (ready.length === 0) {
        const nextArrival = Math.min(...remaining.map((j) => j.arrival));
        const prevTime = time;
        time = nextArrival;
        const newlyReady = remaining.filter((j) => j.arrival <= time).map((j) => j.id);
        steps.push({
          title: `CPU idle until t=${time}ms`,
          caption: `No process is ready at t=${prevTime}ms, so advance the clock to the next arrival at t=${time}ms.`,
          codeLine: 4,
          scene: {
            kind: 'lane',
            minTime: 0,
            maxTime,
            unitLabel: 'ms',
            cursorTime: time,
            cursorLabel: `t=${time}`,
            blocks: buildBlocks(),
            aux: buildAux(newlyReady),
          },
        });
        continue;
      }

      ready.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival);
      const chosen = ready[0];
      const start = time;
      const end = start + chosen.burst;
      const wait = start - chosen.arrival;

      scheduled.set(chosen.id, { start, end, wait });
      order.push(chosen.id);
      totalWait += wait;

      steps.push({
        title: `Pick ${chosen.id} (burst ${chosen.burst}ms)`,
        caption: `Among ready jobs [${ready.map((j) => `${j.id}:${j.burst}`).join(', ')}], ${chosen.id} has the shortest burst. It waits ${wait}ms and runs ${start}..${end}ms.`,
        codeLine: 5,
        scene: {
          kind: 'lane',
          minTime: 0,
          maxTime,
          unitLabel: 'ms',
          cursorTime: start,
          cursorLabel: `t=${start}`,
          blocks: buildBlocks(chosen.id),
          aux: [
            { label: 'Picked', value: `${chosen.id} (wait ${wait}ms)`, tone: 'highlight' },
            ...buildAux(ready.filter((j) => j.id !== chosen.id).map((j) => j.id)),
          ],
        },
      });

      time = end;
      const nextReady = jobs
        .filter((j) => !scheduled.has(j.id) && j.arrival <= time)
        .map((j) => j.id);

      steps.push({
        title: `Finish ${chosen.id} at t=${time}ms`,
        caption: `${chosen.id} completes at t=${time}ms. Advance the CPU clock and inspect the updated ready queue.`,
        codeLine: 7,
        scene: {
          kind: 'lane',
          minTime: 0,
          maxTime,
          unitLabel: 'ms',
          cursorTime: time,
          cursorLabel: `t=${time}`,
          blocks: buildBlocks(),
          aux: buildAux(nextReady),
        },
      });
    }

    const avgWait = jobs.length > 0 ? Number((totalWait / jobs.length).toFixed(2)) : 0;

    steps.push({
      title: 'All processes completed',
      caption: `Execution order: ${order.join(' -> ')}. Total time is ${time}ms with an average waiting time of ${avgWait}ms.`,
      codeLine: 2,
      scene: {
        kind: 'lane',
        minTime: 0,
        maxTime,
        unitLabel: 'ms',
        cursorTime: time,
        cursorLabel: `t=${time}`,
        blocks: buildBlocks(),
        aux: [
          { label: 'Order', value: order.join(' -> '), tone: 'good' },
          { label: 'Avg Wait', value: `${avgWait}ms`, tone: 'good' },
        ],
      },
    });

    return {
      steps,
      output: { order, avgWait, totalTime: time },
    };
  },
};
