import type { AnimationStep, LaneBlock, ProblemDefinition } from '../../engine/types';

export interface Activity {
  id: string;
  label: string;
  start: number;
  end: number;
}

export interface IntervalInput {
  activities: Activity[];
}

export const intervalScheduling: ProblemDefinition<IntervalInput, string[]> = {
  slug: 'interval-scheduling',
  title: 'Workshop Room Booking (Greedy)',
  hook: 'Always book the talk that wraps up earliest to leave the most afternoon open.',
  course: 'greedy',
  difficulty: 'medium',
  stageKind: 'lane',
  intuition:
    'Picking the shortest talk or the earliest start can accidentally block two other talks. Sorting by finish time wins because the earliest-finishing compatible talk always leaves the widest possible remaining schedule for everything after it.',
  timeComplexity: 'O(n log n)',
  spaceComplexity: 'O(n)',
  pseudocode: [
    'sort activities by finish time ascending',
    'picked = [], lastFinish = -infinity',
    'for activity in activities:',
    '  if activity.start >= lastFinish:',
    '    picked.push(activity)',
    '    lastFinish = activity.end',
    'return picked',
  ],
  presets: [
    {
      id: 'studio-day',
      label: '6 Studio Talks',
      input: {
        activities: [
          { id: 'a1', label: 'Clay', start: 1, end: 4 },
          { id: 'a2', label: 'Wood', start: 3, end: 5 },
          { id: 'a3', label: 'Print', start: 0, end: 6 },
          { id: 'a4', label: 'Ink', start: 5, end: 7 },
          { id: 'a5', label: 'Loom', start: 6, end: 10 },
          { id: 'a6', label: 'Glass', start: 8, end: 11 },
        ],
      },
    },
    {
      id: 'trap-short',
      label: 'Short-Talk Trap',
      input: {
        activities: [
          { id: 't1', label: 'Sketch', start: 1, end: 5 },
          { id: 't2', label: 'Mini', start: 4, end: 6 },
          { id: 't3', label: 'Paint', start: 5, end: 9 },
          { id: 't4', label: 'Glaze', start: 8, end: 11 },
        ],
      },
    },
    {
      id: 'packed',
      label: 'Tight Chain',
      input: {
        activities: [
          { id: 'p1', label: 'A', start: 0, end: 3 },
          { id: 'p2', label: 'B', start: 1, end: 4 },
          { id: 'p3', label: 'C', start: 3, end: 6 },
          { id: 'p4', label: 'D', start: 4, end: 8 },
          { id: 'p5', label: 'E', start: 6, end: 9 },
        ],
      },
    },
  ],
  generate(input) {
    const sorted = [...input.activities].sort(
      (a, b) => a.end - b.end || a.start - b.start,
    );
    const minTime = Math.min(...sorted.map((a) => a.start));
    const maxTime = Math.max(...sorted.map((a) => a.end));

    const steps: AnimationStep[] = [];
    const statusById = new Map<string, LaneBlock['state']>();
    const picked: string[] = [];
    let lastFinish = -Infinity;

    const toBlocks = (activeId?: string): LaneBlock[] =>
      sorted.map((act, idx) => ({
        id: act.id,
        label: act.label,
        start: act.start,
        end: act.end,
        row: idx,
        state: act.id === activeId ? 'active' : (statusById.get(act.id) ?? 'idle'),
      }));

    steps.push({
      title: 'Line up talks by finish time',
      caption:
        'Before picking anything, sort all candidate bookings by when they finish. Top rows end soonest, freeing the room fastest.',
      codeLine: 1,
      scene: {
        kind: 'lane',
        minTime,
        maxTime,
        unitLabel: 'h',
        blocks: toBlocks(),
        aux: [
          { label: 'Booked', value: '0' },
          { label: 'Room free at', value: 'Start' },
        ],
      },
    });

    for (const act of sorted) {
      const fits = act.start >= lastFinish;

      steps.push({
        title: `Inspect "${act.label}" (${act.start}h–${act.end}h)`,
        caption:
          lastFinish === -Infinity
            ? `The room is completely open, so "${act.label}" starts cleanly at ${act.start}h.`
            : fits
              ? `"${act.label}" starts at ${act.start}h, which is at or after our last finish (${lastFinish}h). Zero overlap.`
              : `"${act.label}" wants to start at ${act.start}h, while the room is still busy until ${lastFinish}h. Skip it.`,
        codeLine: 4,
        scene: {
          kind: 'lane',
          minTime,
          maxTime,
          unitLabel: 'h',
          cursorTime: lastFinish === -Infinity ? undefined : lastFinish,
          cursorLabel: lastFinish === -Infinity ? undefined : `Free ${lastFinish}h`,
          blocks: toBlocks(act.id),
          aux: [
            { label: 'Booked', value: String(picked.length) },
            {
              label: 'Candidate',
              value: `${act.label} (${act.start}–${act.end}h)`,
              tone: 'highlight',
            },
          ],
        },
      });

      if (fits) {
        picked.push(act.id);
        statusById.set(act.id, 'picked');
        lastFinish = act.end;

        steps.push({
          title: `Book "${act.label}"`,
          caption: `Locked in! The room is now reserved until ${lastFinish}h. Total booked talks: ${picked.length}.`,
          codeLine: 6,
          scene: {
            kind: 'lane',
            minTime,
            maxTime,
            unitLabel: 'h',
            cursorTime: lastFinish,
            cursorLabel: `Free ${lastFinish}h`,
            blocks: toBlocks(),
            aux: [
              { label: 'Booked', value: String(picked.length), tone: 'good' },
              { label: 'Room free at', value: `${lastFinish}h` },
            ],
          },
        });
      } else {
        statusById.set(act.id, 'conflict');

        steps.push({
          title: `Skip "${act.label}" (overlap)`,
          caption: `Crossed off because it collides with our ${lastFinish}h finish line.`,
          codeLine: 3,
          scene: {
            kind: 'lane',
            minTime,
            maxTime,
            unitLabel: 'h',
            cursorTime: lastFinish,
            cursorLabel: `Free ${lastFinish}h`,
            blocks: toBlocks(),
            aux: [
              { label: 'Booked', value: String(picked.length) },
              { label: 'Room free at', value: `${lastFinish}h` },
            ],
          },
        });
      }
    }

    steps.push({
      title: `Schedule complete — ${picked.length} talks fit`,
      caption: `No other combination can squeeze in more than ${picked.length} non-overlapping talks. Greedy by earliest finish is optimal.`,
      codeLine: 7,
      scene: {
        kind: 'lane',
        minTime,
        maxTime,
        unitLabel: 'h',
        cursorTime: lastFinish === -Infinity ? undefined : lastFinish,
        cursorLabel: lastFinish === -Infinity ? undefined : `Done ${lastFinish}h`,
        blocks: toBlocks(),
        aux: [
          { label: 'Max Talks', value: String(picked.length), tone: 'good' },
          {
            label: 'Picked',
            value: sorted
              .filter((a) => picked.includes(a.id))
              .map((a) => a.label)
              .join(' -> '),
            tone: 'highlight',
          },
        ],
      },
    });

    return { steps, output: picked };
  },
};
