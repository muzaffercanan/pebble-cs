import type { AnimationStep, AuxItem, LaneBlock, LaneScene, ProblemDefinition } from '../../engine/types';

export interface SrtfJob {
  id: string;
  arrival: number;
  burst: number;
}

export interface SrtfInput {
  jobs: SrtfJob[];
}

export interface SrtfSlice {
  id: string;
  start: number;
  end: number;
}

export interface SrtfOutput {
  slices: SrtfSlice[];
  completionTimes: Record<string, number>;
  avgWait: number;
  preemptions: number;
  totalTime: number;
}

const PSEUDOCODE = [
  'time = 0; remaining[j] = j.burst',
  'while unfinished jobs remain:',
  '  ready = jobs with arrival <= time and remaining > 0',
  '  if ready is empty: time = next arrival; continue',
  '  pick job in ready with smallest remaining time',
  '  run until completion or next arrival event',
  '  if a newly arrived job has burst < remaining[current]: preempt',
];

export const srtfPreemptiveCpu: ProblemDefinition<SrtfInput, SrtfOutput> = {
  slug: 'srtf-preemptive-cpu',
  title: 'OS Preemptive SRTF Scheduler',
  hook: 'Let a shorter newcomer interrupt the running process mid-burst so tiny jobs never wait behind long ones.',
  course: 'operating-systems',
  difficulty: 'medium',
  stageKind: 'lane',
  intuition:
    'Shortest Remaining Time First (SRTF) is the preemptive cousin of Shortest-Job-First. Whenever a fresh process arrives, the scheduler compares its burst against how much time the running process still has left. If the newcomer can finish sooner, the OS pauses the current task, hands over the CPU immediately, and returns to the interrupted work once shorter jobs drain.',
  timeComplexity: 'O(n^2)',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'cascade-preempt',
      label: 'Cascade Preemptions (4 jobs)',
      input: {
        jobs: [
          { id: 'P1', arrival: 0, burst: 8 }, { id: 'P2', arrival: 1, burst: 4 },
          { id: 'P3', arrival: 2, burst: 2 }, { id: 'P4', arrival: 3, burst: 1 },
        ],
      },
    },
    {
      id: 'short-leader-holds',
      label: 'Leader Stays Shorter (3 jobs)',
      input: {
        jobs: [
          { id: 'P1', arrival: 0, burst: 3 }, { id: 'P2', arrival: 1, burst: 5 }, { id: 'P3', arrival: 2, burst: 2 },
        ],
      },
    },
    {
      id: 'idle-gap-preempt',
      label: 'Idle Gap & Double Preempt (4 jobs)',
      input: {
        jobs: [
          { id: 'P1', arrival: 0, burst: 2 }, { id: 'P2', arrival: 4, burst: 6 },
          { id: 'P3', arrival: 6, burst: 3 }, { id: 'P4', arrival: 7, burst: 1 },
        ],
      },
    },
  ],
  generate(input) {
    const jobs = input.jobs;
    const rowById = new Map(jobs.map((j, idx) => [j.id, idx]));
    const rem = new Map(jobs.map((j) => [j.id, j.burst]));
    const completionTimes: Record<string, number> = {};
    const slices: SrtfSlice[] = [];
    const steps: AnimationStep[] = [];
    let time = 0;
    let preemptions = 0;

    const pickShortest = (ready: SrtfJob[]): SrtfJob =>
      [...ready].sort(
        (a, b) =>
          (rem.get(a.id) ?? 0) - (rem.get(b.id) ?? 0) ||
          a.arrival - b.arrival ||
          (rowById.get(a.id) ?? 0) - (rowById.get(b.id) ?? 0),
      )[0];

    const buildBlocks = (activeSlice?: SrtfSlice): LaneBlock[] => {
      const blocks: LaneBlock[] = slices.map((s, idx) => ({
        id: `s-${idx}-${s.id}`, label: `${s.id} (${s.end - s.start}ms)`, start: s.start, end: s.end,
        row: rowById.get(s.id) ?? 0, state: activeSlice === s ? 'active' : 'picked',
      }));
      if (activeSlice && !slices.includes(activeSlice)) {
        blocks.push({
          id: `cur-${activeSlice.id}-${activeSlice.start}`, label: `${activeSlice.id} (${activeSlice.end - activeSlice.start}ms)`,
          start: activeSlice.start, end: activeSlice.end, row: rowById.get(activeSlice.id) ?? 0, state: 'active',
        });
      }
      for (const job of jobs) {
        const left = rem.get(job.id) ?? 0;
        if (left <= 0) continue;
        const start = Math.max(time, job.arrival);
        blocks.push({
          id: `rem-${job.id}`,
          label: job.arrival <= time ? `${job.id} (${left}ms left)` : `${job.id} (arr ${job.arrival}, b=${left})`,
          start, end: start + left, row: rowById.get(job.id) ?? 0, state: job.arrival <= time ? 'queued' : 'idle',
        });
      }
      return blocks;
    };

    const record = (title: string, caption: string, codeLine: number, aux: AuxItem[], activeSlice?: SrtfSlice) => {
      steps.push({
        title, caption, codeLine,
        scene: { kind: 'lane', minTime: 0, maxTime: 1, unitLabel: 'ms', cursorTime: time, cursorLabel: `t=${time}`, blocks: buildBlocks(activeSlice), aux },
      });
    };

    const readyAtZero = jobs.filter((j) => j.arrival <= 0 && j.burst > 0).map((j) => `${j.id}:${j.burst}`);
    record(
      'Initialize SRTF Scheduler',
      `Loaded ${jobs.length} processes. Blue bars are ready now; cream bars arrive later with their full CPU bursts.`,
      1,
      [{ label: 'Clock', value: '0ms' }, { label: 'Ready', value: readyAtZero.join(', ') || 'none' }, { label: 'Preemptions', value: '0' }],
    );

    while (Object.keys(completionTimes).length < jobs.length) {
      const unfinished = jobs.filter((j) => (rem.get(j.id) ?? 0) > 0);
      const ready = unfinished.filter((j) => j.arrival <= time);
      if (ready.length === 0) {
        const prev = time;
        time = Math.min(...unfinished.map((j) => j.arrival));
        const arrived = unfinished.filter((j) => j.arrival <= time).map((j) => `${j.id}:${rem.get(j.id)}`);
        record(
          `CPU Idle Until t=${time}ms`,
          `No job is ready at t=${prev}ms, so jump the clock to the next arrival at t=${time}ms.`,
          4,
          [{ label: 'Clock', value: `${time}ms` }, { label: 'Ready', value: arrived.join(', '), tone: 'highlight' }],
        );
        continue;
      }

      const chosen = pickShortest(ready);
      const sliceStart = time;
      while (true) {
        const chosenRem = rem.get(chosen.id) ?? 0;
        const futureArrivals = unfinished.filter((j) => j.arrival > time).map((j) => j.arrival);
        const nextArrival = futureArrivals.length > 0 ? Math.min(...futureArrivals) : Infinity;
        const finishTime = time + chosenRem;

        if (finishTime <= nextArrival) {
          time = finishTime;
          rem.set(chosen.id, 0);
          completionTimes[chosen.id] = time;
          const doneSlice: SrtfSlice = { id: chosen.id, start: sliceStart, end: time };
          slices.push(doneSlice);
          record(
            `Run & Finish ${chosen.id} (${sliceStart}–${time}ms)`,
            `${chosen.id} had the shortest remaining burst (${chosenRem}ms) and completes at t=${time}ms without interruption.`,
            6,
            [{ label: 'Finished', value: `${chosen.id} @ ${time}ms`, tone: 'good' }, { label: 'Preemptions', value: String(preemptions) }],
            doneSlice,
          );
          break;
        }

        const remAfter = chosenRem - (nextArrival - time);
        rem.set(chosen.id, remAfter);
        time = nextArrival;

        const arrivedNow = unfinished.filter((j) => j.arrival === time);
        const challenger = pickShortest(unfinished.filter((j) => j.arrival <= time && (rem.get(j.id) ?? 0) > 0));
        if (challenger.id !== chosen.id && (rem.get(challenger.id) ?? 0) < remAfter) {
          preemptions += 1;
          const pausedSlice: SrtfSlice = { id: chosen.id, start: sliceStart, end: time };
          slices.push(pausedSlice);
          record(
            `Preempt ${chosen.id} for ${challenger.id} at t=${time}ms`,
            `${challenger.id} arrives needing ${rem.get(challenger.id)}ms, beating ${chosen.id}'s ${remAfter}ms left. Pause ${chosen.id} and switch.`,
            7,
            [{ label: 'Preempt', value: `${chosen.id} → ${challenger.id}`, tone: 'highlight' }, { label: `${chosen.id} Left`, value: `${remAfter}ms` }, { label: 'Preemptions', value: String(preemptions) }],
            pausedSlice,
          );
          break;
        }

        const arrivedList = arrivedNow.map((j) => `${j.id}(${j.burst}ms)`).join(', ');
        record(
          `${chosen.id} Keeps CPU at t=${time}ms`,
          `${arrivedList} arrived, but ${chosen.id} only has ${remAfter}ms left—keep ${chosen.id} running to avoid an extra switch.`,
          7,
          [{ label: 'Running', value: `${chosen.id} (${remAfter}ms left)`, tone: 'good' }, { label: 'Arrived', value: arrivedList }],
          { id: chosen.id, start: sliceStart, end: time },
        );
      }
    }

    const totalWait = jobs.reduce((sum, j) => sum + ((completionTimes[j.id] ?? 0) - j.arrival - j.burst), 0);
    const avgWait = jobs.length > 0 ? Number((totalWait / jobs.length).toFixed(2)) : 0;
    const totalTime = Math.max(1, time);
    record(
      `SRTF Complete at ${time}ms`,
      `Scheduled ${slices.length} slice(s) across ${jobs.length} jobs with ${preemptions} preemption(s) and ${avgWait}ms average wait.`,
      2,
      [{ label: 'Avg Wait', value: `${avgWait}ms`, tone: 'good' }, { label: 'Preemptions', value: String(preemptions), tone: 'highlight' }, { label: 'Total Time', value: `${time}ms` }],
    );
    for (const step of steps) (step.scene as LaneScene).maxTime = totalTime;

    return { steps, output: { slices, completionTimes, avgWait, preemptions, totalTime } };
  },
};
