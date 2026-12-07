import type { AnimationStep, ArrayPointer, ProblemDefinition, TileState } from '../../engine/types';

export interface FifoPageInput {
  pages: number[];
  frameCount: number;
}

export interface FifoPageOutput {
  faults: number;
  hits: number;
}

export const fifoPageReplacement: ProblemDefinition<FifoPageInput, FifoPageOutput> = {
  slug: 'fifo-page-replacement',
  title: 'OS FIFO Page Replacement',
  hook: 'Load missing memory pages into physical frames and evict whichever page arrived earliest whenever RAM is full.',
  course: 'operating-systems',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Picture a narrow conveyor belt of fixed memory frames: the first page placed on the belt is always the first one pushed off when a new page needs room. A single circular pointer tracks the oldest resident frame, so replacement takes constant bookkeeping without tracking recent use. The trade-off is that even a heavily used page gets evicted once its turn arrives.',
  timeComplexity: 'O(n · k)',
  spaceComplexity: 'O(k)',
  pseudocode: [
    'frames = [empty] * k; nextOut = 0',
    'for page in requests:',
    '  if page in frames:',
    '    hits += 1',
    '  else:',
    '    frames[nextOut] = page; faults += 1',
    '    nextOut = (nextOut + 1) % k',
  ],
  presets: [
    {
      id: 'classic',
      label: 'Classic Stream (3 frames)',
      input: { pages: [7, 0, 1, 2, 0, 3, 0, 4], frameCount: 3 },
    },
    {
      id: 'belady-3',
      label: "Belady's Sequence (3 frames)",
      input: { pages: [1, 2, 3, 4, 1, 2, 5, 1, 2], frameCount: 3 },
    },
    {
      id: 'locality',
      label: 'Hot Working Set (3 frames)',
      input: { pages: [2, 3, 2, 1, 2, 3, 1], frameCount: 3 },
    },
  ],
  generate(input) {
    const k = input.frameCount;
    const frames: (number | null)[] = Array.from({ length: k }, () => null);
    const steps: AnimationStep[] = [];
    let nextOut = 0;
    let faults = 0;
    let hits = 0;

    const frameValues = (): (number | string)[] =>
      frames.map((page) => (page === null ? 'empty' : `P${page}`));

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
          values: frameValues(),
          states,
          pointers,
          aux: [
            { label: 'Request', value: requestLabel },
            { label: 'Faults', value: String(faults), tone: faults > 0 ? 'highlight' : 'default' },
            { label: 'Hits', value: String(hits), tone: hits > 0 ? 'good' : 'default' },
          ],
        },
      });
    };

    pushStep(
      'Initialize Memory Frames',
      `Allocate ${k} empty physical frames. The FIFO pointer starts at frame 0 for the first incoming page.`,
      1,
      frames.map(() => 'idle'),
      [{ index: 0, label: 'nextOut', tone: 'peach' }],
      `0 / ${input.pages.length}`,
    );

    for (let i = 0; i < input.pages.length; i++) {
      const page = input.pages[i];
      const reqLabel = `P${page} (${i + 1}/${input.pages.length})`;
      const hitIndex = frames.indexOf(page);

      if (hitIndex !== -1) {
        hits += 1;
        const states: TileState[] = frames.map((_, idx) => (idx === hitIndex ? 'found' : 'idle'));
        const pointers: ArrayPointer[] = [
          { index: hitIndex, label: 'hit', tone: 'mint' },
          { index: nextOut, label: 'nextOut', tone: 'peach' },
        ];
        pushStep(
          `Page Hit: P${page}`,
          `P${page} is already resident in frame ${hitIndex}. No eviction happens and the FIFO pointer stays at frame ${nextOut}.`,
          4,
          states,
          pointers,
          reqLabel,
        );
        continue;
      }

      const victimSlot = nextOut;
      const evicted = frames[victimSlot];

      if (evicted !== null) {
        const checkStates: TileState[] = frames.map((_, idx) =>
          idx === victimSlot ? 'rejected' : 'idle',
        );
        pushStep(
          `Page Fault: Evict P${evicted}`,
          `P${page} is missing and RAM is full. Frame ${victimSlot} holds the oldest page P${evicted}, so it is chosen for eviction.`,
          6,
          checkStates,
          [{ index: victimSlot, label: 'evict', tone: 'peach' }],
          reqLabel,
        );
      }

      frames[victimSlot] = page;
      faults += 1;
      nextOut = (nextOut + 1) % k;

      const loadStates: TileState[] = frames.map((_, idx) =>
        idx === victimSlot ? 'active' : 'idle',
      );
      const pointers: ArrayPointer[] = [
        { index: victimSlot, label: 'loaded', tone: 'sky' },
        { index: nextOut, label: 'nextOut', tone: 'peach' },
      ];

      pushStep(
        evicted === null ? `Page Fault: Load P${page}` : `Load P${page} into Frame ${victimSlot}`,
        evicted === null
          ? `P${page} missed and filled empty frame ${victimSlot}. Advance nextOut to frame ${nextOut}.`
          : `Replaced P${evicted} with P${page} in frame ${victimSlot}, then advanced nextOut to frame ${nextOut}.`,
        7,
        loadStates,
        pointers,
        reqLabel,
      );
    }

    pushStep(
      'Stream Finished',
      `Processed ${input.pages.length} page requests with ${faults} page faults and ${hits} hits.`,
      2,
      frames.map((page) => (page === null ? 'muted' : 'found')),
      [{ index: nextOut, label: 'nextOut', tone: 'peach' }],
      'done',
    );

    return { steps, output: { faults, hits } };
  },
};
