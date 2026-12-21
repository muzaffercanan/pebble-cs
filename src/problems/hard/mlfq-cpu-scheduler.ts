import type { AnimationStep, AuxItem, LaneBlock, LaneScene, ProblemDefinition } from '../../engine/types';

export interface MlfqJob {
  id: string;
  arrival: number;
  burst: number;
}

export interface MlfqInput {
  quanta: [number, number, number];
  boostInterval: number | null;
  jobs: MlfqJob[];
}

export interface MlfqSlice {
  id: string;
  level: 0 | 1 | 2;
  start: number;
  end: number;
}

export interface MlfqOutput {
  slices: MlfqSlice[];
  completionTimes: Record<string, number>;
  demotions: number;
  preemptions: number;
  boosts: number;
}

const PSEUDOCODE = [
  'new arrivals enter highest queue Q0 (used = 0)',
  'pick front job from highest non-empty queue Q0 -> Q1 -> Q2',
  'if higher-queue job arrives: preempt lower-queue runner',
  'if job exhausts quanta[level]: demote to Q[level + 1] (or rotate Q2)',
  'every boostInterval: lift all unfinished jobs back to Q0',
];

export const mlfqCpuScheduler: ProblemDefinition<MlfqInput, MlfqOutput> = {
  slug: 'mlfq-cpu-scheduler',
  title: 'OS Multi-Level Feedback Queue',
  hook: 'Favor short interactive bursts in top priority queues while sinking CPU hogs downward and boosting starved jobs periodically.',
  course: 'operating-systems',
  difficulty: 'hard',
  stageKind: 'lane',
  intuition:
    'Without knowing burst lengths ahead of time, MLFQ bets every newcomer is interactive and places it in Q0 with a short slice. Jobs that burn through their slice sink to Q1 and Q2 with wider slices, letting fresh short arrivals preempt them—and periodic priority boosts sweep sunken jobs back to Q0 so nobody starves.',
  timeComplexity: 'O(totalTime * Q)',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'demotion-and-preempt',
      label: 'Short Preempts Long (Q=[2,4,8])',
      input: {
        quanta: [2, 4, 8],
        boostInterval: null,
        jobs: [
          { id: 'P1', arrival: 0, burst: 9 }, { id: 'P2', arrival: 3, burst: 2 }, { id: 'P3', arrival: 9, burst: 1 },
        ],
      },
    },
    {
      id: 'priority-boost-rescue',
      label: 'Priority Boost Rescue (S=10ms)',
      input: {
        quanta: [2, 3, 6],
        boostInterval: 10,
        jobs: [
          { id: 'P1', arrival: 0, burst: 8 }, { id: 'P2', arrival: 5, burst: 2 },
          { id: 'P3', arrival: 8, burst: 4 }, { id: 'P4', arrival: 10, burst: 2 },
        ],
      },
    },
    {
      id: 'round-robin-q2',
      label: 'Shared Q2 Round-Robin (Q=[2,3,4])',
      input: {
        quanta: [2, 3, 4],
        boostInterval: null,
        jobs: [
          { id: 'P1', arrival: 0, burst: 10 }, { id: 'P2', arrival: 0, burst: 9 }, { id: 'P3', arrival: 3, burst: 1 },
        ],
      },
    },
  ],
  generate(input) {
    const { quanta, boostInterval, jobs } = input;
    const rowById = new Map(jobs.map((j, idx) => [j.id, idx]));
    const rem = new Map(jobs.map((j) => [j.id, j.burst]));
    const level = new Map<string, 0 | 1 | 2>();
    const used = new Map<string, number>();
    const queues: [string[], string[], string[]] = [[], [], []];
    const slices: MlfqSlice[] = [];
    const completionTimes: Record<string, number> = {};
    const steps: AnimationStep[] = [];
    let demotions = 0, preemptions = 0, boosts = 0, t = 0;
    let current: { id: string; level: 0 | 1 | 2; start: number } | null = null;

    const buildBlocks = (now: number, activeIdx?: number): LaneBlock[] => {
      const blocks: LaneBlock[] = slices.map((s, idx) => ({
        id: `s-${idx}-${s.id}`, label: `${s.id}·Q${s.level}`, start: s.start, end: s.end,
        row: rowById.get(s.id) ?? 0, state: idx === activeIdx ? 'active' : 'picked',
      }));
      for (const job of jobs) {
        const left = rem.get(job.id) ?? 0;
        if (left <= 0) continue;
        const start = Math.max(now, job.arrival);
        const lvl = level.get(job.id) ?? 0;
        blocks.push({
          id: `rem-${job.id}`,
          label: job.arrival <= now ? `${job.id} (Q${lvl}, ${left}ms)` : `${job.id} (arr ${job.arrival}, ${left}ms)`,
          start, end: start + left, row: rowById.get(job.id) ?? 0, state: job.arrival <= now ? 'queued' : 'idle',
        });
      }
      return blocks;
    };

    const record = (title: string, caption: string, codeLine: number, now: number, activeIdx?: number, extra: AuxItem[] = []) => {
      steps.push({
        title, caption, codeLine,
        scene: {
          kind: 'lane', minTime: 0, maxTime: 1, unitLabel: 'ms', cursorTime: now, cursorLabel: `t=${now}`,
          blocks: buildBlocks(now, activeIdx),
          aux: [{ label: 'Q0', value: queues[0].join(',') || '—' }, { label: 'Q1', value: queues[1].join(',') || '—' }, { label: 'Q2', value: queues[2].join(',') || '—' }, ...extra],
        },
      });
    };

    for (const j of jobs) {
      if (j.arrival === 0) { queues[0].push(j.id); level.set(j.id, 0); used.set(j.id, 0); }
    }
    record(
      `Seed MLFQ at t=0ms (Q=[${quanta.join(',')}])`,
      `Three priority levels use slices ${quanta.join('/')}ms${boostInterval ? ` with priority boost every ${boostInterval}ms` : ''}. Arrivals start at Q0.`,
      1, 0, undefined, [{ label: 'Boost', value: boostInterval ? `${boostInterval}ms` : 'Off' }],
    );

    while (Object.keys(completionTimes).length < jobs.length) {
      if (boostInterval !== null && t > 0 && t % boostInterval === 0) {
        if (current) {
          slices.push({ id: current.id, level: current.level, start: current.start, end: t });
          queues[current.level].unshift(current.id);
          current = null;
        }
        const merged = [...queues[0], ...queues[1], ...queues[2]];
        if (queues[1].length > 0 || queues[2].length > 0 || merged.some((id) => (used.get(id) ?? 0) > 0)) {
          const moved = queues[1].length + queues[2].length;
          queues[0] = merged; queues[1] = []; queues[2] = [];
          for (const id of merged) { level.set(id, 0); used.set(id, 0); }
          for (const j of jobs) {
            if (j.arrival === t && !level.has(j.id)) { queues[0].push(j.id); level.set(j.id, 0); used.set(j.id, 0); }
          }
          boosts += 1;
          record(
            `Priority Boost at t=${t}ms`,
            moved > 0
              ? `Interval S=${boostInterval}ms reached: lift ${moved} sunken job(s) back into Q0 and reset slice counters to prevent starvation.`
              : `Interval S=${boostInterval}ms reached: reset slice counters in Q0.`,
            5, t, undefined, [{ label: 'Boosts', value: String(boosts), tone: 'good' }],
          );
        }
      }

      const arrivedNow = jobs.filter((j) => j.arrival === t && !level.has(j.id));
      if (arrivedNow.length > 0) {
        for (const j of arrivedNow) { queues[0].push(j.id); level.set(j.id, 0); used.set(j.id, 0); }
        if (current && current.level > 0) {
          const prevLvl = current.level, prevId = current.id;
          slices.push({ id: prevId, level: prevLvl, start: current.start, end: t });
          queues[prevLvl].unshift(prevId);
          current = null;
          preemptions += 1;
          record(
            `Preempt ${prevId} (Q${prevLvl}) for ${arrivedNow.map((j) => j.id).join(', ')} (Q0)`,
            `${arrivedNow.map((j) => j.id).join(', ')} enters top queue Q0, interrupting ${prevId} in Q${prevLvl} (${rem.get(prevId)}ms left).`,
            3, t, slices.length - 1, [{ label: 'Preempts', value: String(preemptions), tone: 'highlight' }],
          );
        }
      }

      if (!current && queues[0].length === 0 && queues[1].length === 0 && queues[2].length === 0) {
        t = Math.min(...jobs.filter((j) => (rem.get(j.id) ?? 0) > 0).map((j) => j.arrival));
        record(`CPU Idle Until t=${t}ms`, `All queues are empty; jump clock to next arrival at ${t}ms.`, 2, t);
        continue;
      }

      if (!current) {
        const lvl = ([0, 1, 2] as const).find((q) => queues[q].length > 0)!;
        current = { id: queues[lvl].shift()!, level: lvl, start: t };
      }

      const cur = current;
      const nextT = t + 1;
      const left = (rem.get(cur.id) ?? 0) - 1;
      const u = (used.get(cur.id) ?? 0) + 1;
      rem.set(cur.id, left);
      used.set(cur.id, u);
      t = nextT;

      if (left === 0) {
        slices.push({ id: cur.id, level: cur.level, start: cur.start, end: nextT });
        completionTimes[cur.id] = nextT;
        current = null;
        record(
          `${cur.id} Finishes in Q${cur.level} (${cur.start}–${nextT}ms)`,
          `${cur.id} completes its remaining burst inside Q${cur.level} at t=${nextT}ms.`,
          2, nextT, slices.length - 1, [{ label: 'Done', value: `${cur.id} @ ${nextT}ms`, tone: 'good' }],
        );
      } else if (u === quanta[cur.level]) {
        slices.push({ id: cur.id, level: cur.level, start: cur.start, end: nextT });
        used.set(cur.id, 0);
        current = null;
        if (cur.level < 2) {
          const nextLvl = (cur.level + 1) as 0 | 1 | 2;
          level.set(cur.id, nextLvl);
          queues[nextLvl].push(cur.id);
          demotions += 1;
          record(
            `Demote ${cur.id}: Q${cur.level} → Q${nextLvl} at ${nextT}ms`,
            `${cur.id} spent its full ${quanta[cur.level]}ms Q${cur.level} slice with ${left}ms left, sinking to Q${nextLvl}.`,
            4, nextT, slices.length - 1, [{ label: 'Demotions', value: String(demotions), tone: 'highlight' }],
          );
        } else {
          queues[2].push(cur.id);
          record(
            `Rotate ${cur.id} in Q2 (${cur.start}–${nextT}ms)`,
            `${cur.id} finished a ${quanta[2]}ms Q2 slice with ${left}ms left and rotates to the tail of Q2.`,
            4, nextT, slices.length - 1, [{ label: 'Left', value: `${cur.id}: ${left}ms` }],
          );
        }
      }
    }

    const totalTime = Math.max(1, t);
    record(
      `MLFQ Schedule Complete at ${totalTime}ms`,
      `Ran ${slices.length} slices across ${jobs.length} jobs (${demotions} demotion${demotions === 1 ? '' : 's'}, ${preemptions} preemption${preemptions === 1 ? '' : 's'}, ${boosts} boost${boosts === 1 ? '' : 's'}).`,
      2, totalTime, undefined,
      [{ label: 'Demotions', value: String(demotions) }, { label: 'Preempts', value: String(preemptions), tone: 'highlight' }, { label: 'Boosts', value: String(boosts), tone: boosts > 0 ? 'good' : 'default' }],
    );
    for (const step of steps) (step.scene as LaneScene).maxTime = totalTime;

    return { steps, output: { slices, completionTimes, demotions, preemptions, boosts } };
  },
};
