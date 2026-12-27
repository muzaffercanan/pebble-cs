import type { AnimationStep, ArrayPointer, ProblemDefinition, TileState } from '../../engine/types';

export interface LfuCacheInput { pages: number[]; capacity: number; }

export interface LfuEviction {
  evicted: number;
  freq: number;
  replacedBy: number;
  slot: number;
  tieBreak: boolean;
}

export interface LfuCacheOutput {
  faults: number;
  hits: number;
  finalFrames: number[];
  finalFreqs: number[];
  evictions: LfuEviction[];
}

interface SlotEntry { page: number; freq: number; lastUse: number; }

const PSEUDOCODE = [
  'frames = [empty] * k; freq = {}; lastUse = {}',
  'for t, page in enumerate(requests):',
  '  if page in frames:',
  '    freq[page] += 1; lastUse[page] = t; hits += 1',
  '  else (fault):',
  '    if free frame exists: load page (freq=1, lastUse=t)',
  '    else: evict argmin(freq, lastUse) and load page',
];

export const lfuCacheEviction: ProblemDefinition<LfuCacheInput, LfuCacheOutput> = {
  slug: 'lfu-cache-eviction',
  title: 'OS LFU Cache Eviction',
  hook: 'Evict the least frequently used cache page on a miss, breaking frequency ties with the oldest touch time.',
  course: 'operating-systems',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'LRU treats a page read fifty times the same as a one-off visitor if both arrived around the same cycle. LFU keeps a hit counter beside each frame so heavily reused pages stay pinned against occasional scans. When RAM fills up, the cache evicts the lowest frequency count first—and only breaks ties by dropping whichever tied page sat untouched the longest.',
  timeComplexity: 'O(1) with frequency buckets, O(k) scan',
  spaceComplexity: 'O(k)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'tie-break-shield',
      label: 'Hot Page Shield & LRU Tie-Break (3 frames)',
      input: { pages: [1, 2, 1, 3, 4, 1, 5, 2], capacity: 3 },
    },
    {
      id: 'recency-beats-lru',
      label: 'Frequency Outweighs Recency (3 frames)',
      input: { pages: [2, 3, 2, 3, 1, 4, 2, 3], capacity: 3 },
    },
    {
      id: 'two-frame-shield',
      label: 'Two-Frame Hot Shield (2 frames)',
      input: { pages: [5, 5, 6, 7, 5, 8], capacity: 2 },
    },
  ],
  generate(input) {
    const k = input.capacity;
    const frames: (SlotEntry | null)[] = Array.from({ length: k }, () => null);
    const evictions: LfuEviction[] = [];
    const steps: AnimationStep[] = [];
    let faults = 0;
    let hits = 0;

    const tileValues = (): (number | string)[] =>
      frames.map((slot) => (slot === null ? 'empty' : `P${slot.page}:f${slot.freq}`));

    const minFreqText = (): string => {
      const counts = frames.filter((s): s is SlotEntry => s !== null).map((s) => s.freq);
      return counts.length === 0 ? '—' : String(Math.min(...counts));
    };

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      states: TileState[],
      pointers: ArrayPointer[],
      requestLabel: string,
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'array',
          values: tileValues(),
          states,
          pointers,
          aux: [
            { label: 'Request', value: requestLabel },
            { label: 'Min Freq', value: minFreqText() },
            { label: 'Faults', value: String(faults), tone: faults > 0 ? 'highlight' : 'default' },
            { label: 'Hits', value: String(hits), tone: hits > 0 ? 'good' : 'default' },
          ],
        },
      });
    };

    pushStep(
      'Allocate Empty LFU Frames',
      `Start with ${k} empty cache frames. Each tile tracks Page:fFreq; ties on minimum frequency fall back to oldest touch time.`,
      1,
      frames.map(() => 'idle'),
      [{ index: 0, label: 'free', tone: 'sky' }],
      `0 / ${input.pages.length}`,
    );

    for (let t = 0; t < input.pages.length; t++) {
      const page = input.pages[t];
      const reqLabel = `P${page} (t=${t})`;
      const hitIdx = frames.findIndex((slot) => slot !== null && slot.page === page);

      if (hitIdx !== -1) {
        const slot = frames[hitIdx]!;
        slot.freq += 1;
        slot.lastUse = t;
        hits += 1;

        pushStep(
          `Cache Hit: P${page} → f=${slot.freq}`,
          `P${page} is already in F${hitIdx}. Bump its frequency to ${slot.freq} and stamp lastUse = t${t} so it resists eviction.`,
          4,
          frames.map((_, idx) => (idx === hitIdx ? 'found' : 'idle')),
          [{ index: hitIdx, label: `hit f=${slot.freq}`, tone: 'mint' }],
          reqLabel,
        );
        continue;
      }

      faults += 1;
      const freeIdx = frames.indexOf(null);

      if (freeIdx !== -1) {
        frames[freeIdx] = { page, freq: 1, lastUse: t };
        pushStep(
          `Cold Miss: Load P${page} into F${freeIdx}`,
          `P${page} is absent and F${freeIdx} is open. Seat P${page} with frequency 1 and touch time t=${t}.`,
          6,
          frames.map((_, idx) => (idx === freeIdx ? 'active' : 'idle')),
          [{ index: freeIdx, label: 'f=1', tone: 'sky' }],
          reqLabel,
        );
        continue;
      }

      const filled = frames.map((slot, idx) => ({ slot: slot!, idx }));
      const minFreq = Math.min(...filled.map((item) => item.slot.freq));
      const tied = filled.filter((item) => item.slot.freq === minFreq);
      tied.sort((a, b) => a.slot.lastUse - b.slot.lastUse);

      const victim = tied[0];
      const tieBreak = tied.length > 1;
      evictions.push({ evicted: victim.slot.page, freq: minFreq, replacedBy: page, slot: victim.idx, tieBreak });

      const tiedIndices = new Set(tied.map((item) => item.idx));
      const victimStates: TileState[] = frames.map((_, idx) =>
        idx === victim.idx ? 'rejected' : tiedIndices.has(idx) ? 'compare' : 'idle',
      );
      const victimPointers: ArrayPointer[] = [
        { index: victim.idx, label: tieBreak ? 'oldest min' : `min f=${minFreq}`, tone: 'peach' },
        ...tied.slice(1).map((item) => ({ index: item.idx, label: `t=${item.slot.lastUse}`, tone: 'lemon' as const })),
      ];

      pushStep(
        tieBreak
          ? `Tie at f=${minFreq}: Evict Oldest P${victim.slot.page}`
          : `Evict Lowest Freq: P${victim.slot.page} (f=${minFreq})`,
        tieBreak
          ? `${tied.map((item) => `P${item.slot.page}(t=${item.slot.lastUse})`).join(' and ')} tie at lowest frequency ${minFreq}. Drop P${victim.slot.page} in F${victim.idx} because t=${victim.slot.lastUse} is older.`
          : `P${victim.slot.page} in F${victim.idx} has the sole lowest frequency (${minFreq}), so evict it while busier frames stay pinned.`,
        7,
        victimStates,
        victimPointers,
        reqLabel,
      );

      frames[victim.idx] = { page, freq: 1, lastUse: t };
      pushStep(
        `Replace F${victim.idx} with P${page}`,
        `Load P${page} into freed slot F${victim.idx} with fresh frequency 1 and lastUse t=${t}.`,
        7,
        frames.map((_, idx) => (idx === victim.idx ? 'active' : 'idle')),
        [{ index: victim.idx, label: 'loaded', tone: 'sky' }],
        reqLabel,
      );
    }

    pushStep(
      'LFU Workload Complete',
      `Served ${input.pages.length} requests with ${faults} faults and ${hits} hits across ${k} cache frames.`,
      2,
      frames.map((slot) => (slot === null ? 'muted' : 'found')),
      [],
      'done',
    );

    return {
      steps,
      output: {
        faults,
        hits,
        finalFrames: frames.map((slot) => (slot === null ? -1 : slot.page)),
        finalFreqs: frames.map((slot) => (slot === null ? 0 : slot.freq)),
        evictions,
      },
    };
  },
};
