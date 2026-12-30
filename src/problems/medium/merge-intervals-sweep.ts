import type { AnimationStep, AuxItem, LaneBlock, ProblemDefinition } from '../../engine/types';

export interface RawInterval {
  id: string;
  start: number;
  end: number;
}

export interface MergeIntervalsInput {
  intervals: RawInterval[];
}

export interface MergeIntervalsOutput {
  merged: [number, number][];
  mergeCount: number;
  keptCount: number;
}

interface MergedSpan {
  start: number;
  end: number;
  sources: string[];
}

const PSEUDOCODE = [
  'sort intervals by (start asc, end asc)',
  'merged = [intervals[0]]',
  'for next in intervals[1..]:',
  '  tail = merged.last()',
  '  if next.start <= tail.end:',
  '    tail.end = max(tail.end, next.end)  // absorb or extend',
  '  else:',
  '    merged.push(next)  // tail is safe to lock',
  'return merged',
];

export const mergeIntervalsSweep: ProblemDefinition<MergeIntervalsInput, MergeIntervalsOutput> = {
  slug: 'merge-intervals-sweep',
  title: 'Merge Overlapping Intervals',
  hook: 'Sort ranges by start time so any overlap must hit the very last merged bar on your shelf.',
  course: 'algorithms-dsa',
  difficulty: 'medium',
  stageKind: 'lane',
  intuition:
    'Checking every pair for overlap takes quadratic work, but sorting by start time lines intervals up chronologically. Once sorted, an earlier closed bar can never touch anything ahead of the active tail because the tail starts at or after it. Each new interval only checks whether its start lands on or before the tail end: if yes, stretch the tail to max(tail.end, next.end); if not, lock the tail and open a fresh bar.',
  timeComplexity: 'O(n log n)',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'chain-and-touching',
      label: 'Overlaps & Touching Ends (5)',
      input: {
        intervals: [
          { id: 'I1', start: 8, end: 10 },
          { id: 'I2', start: 1, end: 3 },
          { id: 'I3', start: 15, end: 18 },
          { id: 'I4', start: 2, end: 6 },
          { id: 'I5', start: 6, end: 7 },
        ],
      },
    },
    {
      id: 'swallowed-inner-spans',
      label: 'Swallowed Inner Spans (4)',
      input: {
        intervals: [
          { id: 'B', start: 2, end: 5 },
          { id: 'A', start: 1, end: 10 },
          { id: 'D', start: 9, end: 12 },
          { id: 'C', start: 4, end: 8 },
        ],
      },
    },
    {
      id: 'all-disjoint',
      label: 'All Disjoint Gaps (4)',
      input: {
        intervals: [
          { id: 'D1', start: 10, end: 12 },
          { id: 'D2', start: 1, end: 3 },
          { id: 'D3', start: 7, end: 9 },
          { id: 'D4', start: 4, end: 6 },
        ],
      },
    },
  ],
  generate(input) {
    const raw = input.intervals;
    const sorted = [...raw].sort(
      (a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id),
    );
    const minTime = Math.min(...sorted.map((iv) => iv.start));
    const maxTime = Math.max(...sorted.map((iv) => iv.end));
    const mergedRow = sorted.length;
    const steps: AnimationStep[] = [];
    const merged: MergedSpan[] = [];
    let mergeCount = 0;

    const formatMerged = () =>
      merged.length > 0 ? merged.map((m) => `[${m.start},${m.end}]`).join(' ') : 'empty';

    const buildSweepBlocks = (activeInputIdx: number | null, settledUpTo: number, finalDone = false): LaneBlock[] => {
      const blocks: LaneBlock[] = sorted.map((iv, idx) => ({
        id: iv.id,
        label: `${iv.id} [${iv.start},${iv.end}]`,
        start: iv.start,
        end: iv.end,
        row: idx,
        state: finalDone
          ? 'picked'
          : idx === activeInputIdx
            ? 'active'
            : idx <= settledUpTo
              ? 'picked'
              : 'queued',
      }));
      merged.forEach((m, idx) => {
        const isTail = idx === merged.length - 1;
        blocks.push({
          id: `M-${idx}`,
          label: `M${idx + 1} [${m.start},${m.end}]`,
          start: m.start,
          end: m.end,
          row: mergedRow,
          state: finalDone || !isTail ? 'picked' : 'active',
        });
      });
      return blocks;
    };

    const record = (
      title: string,
      caption: string,
      codeLine: number,
      cursorTime: number,
      cursorLabel: string,
      blocks: LaneBlock[],
      extraAux: AuxItem[],
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'lane',
          minTime,
          maxTime,
          cursorTime,
          cursorLabel,
          blocks,
          aux: [{ label: 'Merged', value: formatMerged(), tone: merged.length > 0 ? 'good' : 'default' }, ...extraAux],
        },
      });
    };

    record(
      `Raw Unsorted Input (${raw.length} Intervals)`,
      'Intervals arrive out of order, so an overlapping partner could hide anywhere in the list.',
      1,
      minTime,
      'raw',
      raw.map((iv, idx) => ({ id: iv.id, label: `${iv.id} [${iv.start},${iv.end}]`, start: iv.start, end: iv.end, row: idx, state: 'idle' })),
      [{ label: 'Order', value: 'unsorted' }],
    );

    record(
      'Sort Intervals by Start Time',
      `Sorting gives ${sorted.map((iv) => `[${iv.start},${iv.end}]`).join(' ')}. Now overlaps can only happen against the newest tail bar.`,
      1,
      sorted[0].start,
      `s=${sorted[0].start}`,
      buildSweepBlocks(null, -1),
      [{ label: 'Order', value: 'sorted asc', tone: 'highlight' }],
    );

    merged.push({ start: sorted[0].start, end: sorted[0].end, sources: [sorted[0].id] });
    record(
      `Seed Tail with ${sorted[0].id} [${sorted[0].start},${sorted[0].end}]`,
      `Start the bottom merged shelf with ${sorted[0].id} [${sorted[0].start},${sorted[0].end}] as the active tail.`,
      2,
      sorted[0].end,
      `tail=${sorted[0].end}`,
      buildSweepBlocks(0, 0),
      [{ label: 'Tail', value: `[${sorted[0].start},${sorted[0].end}]`, tone: 'highlight' }],
    );

    for (let i = 1; i < sorted.length; i++) {
      const next = sorted[i];
      const tail = merged[merged.length - 1];
      if (next.start <= tail.end) {
        const prevEnd = tail.end;
        const absorbed = next.end <= prevEnd;
        tail.end = Math.max(prevEnd, next.end);
        tail.sources.push(next.id);
        mergeCount += 1;
        record(
          absorbed
            ? `Swallow ${next.id} [${next.start},${next.end}] Inside Tail`
            : `Extend Tail with ${next.id} [${next.start},${next.end}] -> [${tail.start},${tail.end}]`,
          absorbed
            ? `Since ${next.start} <= ${prevEnd}, ${next.id} overlaps, and max(${prevEnd}, ${next.end}) = ${prevEnd} keeps the tail from shrinking.`
            : `${next.start} <= ${prevEnd} (${next.start === prevEnd ? 'touching endpoint' : 'overlapping span'}), so stretch the tail end to ${tail.end}.`,
          6,
          tail.end,
          `tail=${tail.end}`,
          buildSweepBlocks(i, i),
          [
            { label: 'Check', value: `${next.start} <= ${prevEnd}`, tone: 'good' },
            { label: 'Merges', value: String(mergeCount) },
          ],
        );
      } else {
        const prevTailEnd = tail.end;
        merged.push({ start: next.start, end: next.end, sources: [next.id] });
        record(
          `Gap After ${prevTailEnd} — Start New Bar ${next.id} [${next.start},${next.end}]`,
          `Since ${next.start} > ${prevTailEnd} and every later interval starts >= ${next.start}, the old tail can never overlap again. Lock it and open [${next.start},${next.end}].`,
          8,
          next.start,
          `gap>${prevTailEnd}`,
          buildSweepBlocks(i, i),
          [
            { label: 'Check', value: `${next.start} > ${prevTailEnd}`, tone: 'highlight' },
            { label: 'Bars', value: String(merged.length) },
          ],
        );
      }
    }

    record(
      `Sweep Complete (${merged.length} Disjoint Intervals)`,
      `Collapsed ${sorted.length} intervals into ${merged.length} disjoint bar${merged.length === 1 ? '' : 's'} with ${mergeCount} merge${mergeCount === 1 ? '' : 's'}.`,
      9,
      maxTime,
      `done@${maxTime}`,
      buildSweepBlocks(null, sorted.length - 1, true),
      [
        { label: 'Output Bars', value: String(merged.length), tone: 'good' },
        { label: 'Total Merges', value: String(mergeCount), tone: 'good' },
      ],
    );

    return {
      steps,
      output: {
        merged: merged.map((m) => [m.start, m.end]),
        mergeCount,
        keptCount: merged.length,
      },
    };
  },
};
