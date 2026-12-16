import type { AnimationStep, ArrayPointer, ProblemDefinition, TileState } from '../../engine/types';

export interface ClockPageInput {
  pages: number[];
  frameCount: number;
}

export interface ClockPageOutput {
  faults: number;
  hits: number;
  finalFrames: number[];
  finalRefBits: number[];
  hand: number;
}

const PSEUDOCODE = [
  'frames = [empty] * k; ref = [0] * k; hand = 0',
  'for page in requests:',
  '  if page in frames[idx]: ref[idx] = 1; hits += 1',
  '  else (page fault):',
  '    while frames[hand] != empty and ref[hand] == 1:',
  '      ref[hand] = 0; hand = (hand + 1) % k',
  '    frames[hand] = page; ref[hand] = 1; hand = (hand + 1) % k',
];

export const clockPageReplacement: ProblemDefinition<ClockPageInput, ClockPageOutput> = {
  slug: 'clock-page-replacement',
  title: 'OS Clock (Second-Chance) Paging',
  hook: 'Sweep a clock hand around physical RAM frames, clearing reference bits to 0 until an untouched page can be evicted.',
  course: 'operating-systems',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'FIFO kicks out the oldest page even when a program keeps reading it every cycle. The Clock algorithm arranges frames in a ring and stamps each slot with a 1-bit use flag whenever it is hit. When RAM is full, the clock hand checks one frame at a time: a 1 bit buys that page a second chance (flipped to 0) while the hand moves on, and the first frame with bit 0 gets replaced.',
  timeComplexity: 'O(n · k) worst, O(1) amortized',
  spaceComplexity: 'O(k)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'second-chance-save',
      label: 'Second-Chance Saves P0 (3 frames)',
      input: { pages: [7, 0, 1, 2, 0, 3, 0, 4], frameCount: 3 },
    },
    {
      id: 'hot-page-shield',
      label: 'Hot Page P1 Shielded (3 frames)',
      input: { pages: [1, 2, 3, 1, 4, 1, 5, 1], frameCount: 3 },
    },
    {
      id: 'all-misses',
      label: 'Zero Hits Degrades to FIFO (3 frames)',
      input: { pages: [1, 2, 3, 4, 1, 2], frameCount: 3 },
    },
  ],
  generate(input) {
    const k = input.frameCount;
    const frames: (number | null)[] = Array.from({ length: k }, () => null);
    const refBits: number[] = Array.from({ length: k }, () => 0);
    const steps: AnimationStep[] = [];
    let hand = 0;
    let faults = 0;
    let hits = 0;

    const tileValues = (): (number | string)[] =>
      frames.map((page, idx) => (page === null ? 'empty' : `P${page}:${refBits[idx]}`));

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
            { label: 'Hand', value: `F${hand}` },
            { label: 'Faults', value: String(faults), tone: faults > 0 ? 'highlight' : 'default' },
            { label: 'Hits', value: String(hits), tone: hits > 0 ? 'good' : 'default' },
          ],
        },
      });
    };

    pushStep(
      'Initialize Clock Ring',
      `Allocate ${k} empty frames with reference bits set to 0. Place the clock hand on frame 0.`,
      1,
      frames.map(() => 'idle'),
      [{ index: 0, label: 'hand', tone: 'peach' }],
      `0 / ${input.pages.length}`,
    );

    for (let i = 0; i < input.pages.length; i++) {
      const page = input.pages[i];
      const reqLabel = `P${page} (${i + 1}/${input.pages.length})`;
      const hitIdx = frames.indexOf(page);

      if (hitIdx !== -1) {
        const wasZero = refBits[hitIdx] === 0;
        refBits[hitIdx] = 1;
        hits += 1;
        const states: TileState[] = frames.map((_, idx) => (idx === hitIdx ? 'found' : 'idle'));
        pushStep(
          `Page Hit: P${page} in F${hitIdx}`,
          wasZero
            ? `P${page} is resident in frame ${hitIdx}. Flip its reference bit back to 1 so it survives the next sweep; the hand stays at F${hand}.`
            : `P${page} is already in frame ${hitIdx} with R=1. Keep its second-chance bit set; the hand stays at F${hand}.`,
          3,
          states,
          [
            { index: hitIdx, label: 'hit R=1', tone: 'mint' },
            { index: hand, label: 'hand', tone: 'peach' },
          ],
          reqLabel,
        );
        continue;
      }

      faults += 1;

      while (frames[hand] !== null && refBits[hand] === 1) {
        const spared = frames[hand]!;
        const sweptSlot = hand;
        refBits[sweptSlot] = 0;
        hand = (hand + 1) % k;

        const states: TileState[] = frames.map((_, idx) => (idx === sweptSlot ? 'compare' : 'idle'));
        pushStep(
          `Spare P${spared} at F${sweptSlot} (R: 1→0)`,
          `Frame ${sweptSlot} holds P${spared} with R=1, so it earns a second chance. Clear its bit to 0 and advance the hand to F${hand}.`,
          6,
          states,
          [
            { index: sweptSlot, label: 'R→0', tone: 'lemon' },
            { index: hand, label: 'hand', tone: 'peach' },
          ],
          reqLabel,
        );
      }

      const target = hand;
      const evicted = frames[target];

      if (evicted !== null) {
        const victimStates: TileState[] = frames.map((_, idx) =>
          idx === target ? 'rejected' : 'idle',
        );
        pushStep(
          `Evict P${evicted} at F${target} (R=0)`,
          `P${evicted} in frame ${target} has R=0, meaning it was untouched since the hand last passed. Evict it to free frame ${target}.`,
          7,
          victimStates,
          [{ index: target, label: 'victim', tone: 'peach' }],
          reqLabel,
        );
      }

      frames[target] = page;
      refBits[target] = 1;
      hand = (hand + 1) % k;

      const loadStates: TileState[] = frames.map((_, idx) => (idx === target ? 'active' : 'idle'));
      pushStep(
        evicted === null ? `Load P${page} into F${target}` : `Replace F${target} with P${page}`,
        evicted === null
          ? `Frame ${target} is empty. Place P${page} with R=1 and advance the clock hand to F${hand}.`
          : `Load P${page} into frame ${target} with R=1 and advance the clock hand to F${hand}.`,
        7,
        loadStates,
        [
          { index: target, label: 'loaded', tone: 'sky' },
          { index: hand, label: 'hand', tone: 'peach' },
        ],
        reqLabel,
      );
    }

    pushStep(
      'Paging Trace Complete',
      `Served ${input.pages.length} requests with ${faults} faults and ${hits} hits. Final clock hand rests at F${hand}.`,
      2,
      frames.map((page) => (page === null ? 'muted' : 'found')),
      [{ index: hand, label: 'hand', tone: 'peach' }],
      'done',
    );

    return {
      steps,
      output: {
        faults,
        hits,
        finalFrames: frames.map((p) => p ?? -1),
        finalRefBits: [...refBits],
        hand,
      },
    };
  },
};
