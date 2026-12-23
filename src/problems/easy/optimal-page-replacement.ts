import type { AnimationStep, ArrayPointer, ProblemDefinition, TileState } from '../../engine/types';

export interface OptimalPageInput {
  pages: number[];
  frameCount: number;
}

export interface OptimalEviction {
  page: number;
  replacedBy: number;
  nextDistance: number | null;
}

export interface OptimalPageOutput {
  faults: number;
  hits: number;
  finalFrames: number[];
  evictions: OptimalEviction[];
}

const PSEUDOCODE = [
  'frames = [empty] * k',
  'for i, page in enumerate(requests):',
  '  if page in frames: hits += 1',
  '  else (page fault):',
  '    if free slot exists: load page into free slot',
  '    else: pick frame whose next use in requests[i+1:] is farthest (or inf)',
  '    evict victim and place page in that slot',
];

function nextUseIndex(pages: number[], startIdx: number, page: number): number | null {
  for (let j = startIdx; j < pages.length; j++) {
    if (pages[j] === page) return j;
  }
  return null;
}

export const optimalPageReplacement: ProblemDefinition<OptimalPageInput, OptimalPageOutput> = {
  slug: 'optimal-page-replacement',
  title: 'OS Belady Optimal Paging',
  hook: 'Peek down the future request list on every page fault and evict whichever resident page stays untouched the longest.',
  course: 'operating-systems',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'If you hold a crystal ball showing every future memory request, you should never kick out a page you will read in two steps while keeping one you never touch again. Belady\'s Optimal rule (MIN) checks the next appearance of every resident page and drops the one farthest down the line. Because an online OS cannot read the future, this gives the theoretical floor for page faults.',
  timeComplexity: 'O(n · k) with precomputed next-use, O(n² · k) naive',
  spaceComplexity: 'O(k)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'textbook-lookahead',
      label: 'Textbook Lookahead (3 frames)',
      input: { pages: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3], frameCount: 3 },
    },
    {
      id: 'belady-4-frames',
      label: '4-Frame Horizon (4 frames)',
      input: { pages: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3], frameCount: 4 },
    },
    {
      id: 'never-used-evict',
      label: 'Dead-Page Eviction (3 frames)',
      input: { pages: [1, 2, 3, 4, 2, 1, 5, 2, 1], frameCount: 3 },
    },
  ],
  generate(input) {
    const k = input.frameCount;
    const frames: (number | null)[] = Array.from({ length: k }, () => null);
    const evictions: OptimalEviction[] = [];
    const steps: AnimationStep[] = [];
    let faults = 0;
    let hits = 0;

    const tileValues = (fromStep: number): (number | string)[] =>
      frames.map((page) => {
        if (page === null) return 'empty';
        const nextIdx = nextUseIndex(input.pages, fromStep, page);
        return nextIdx === null ? `P${page}:inf` : `P${page}:+${nextIdx - fromStep + 1}`;
      });

    const upcomingPreview = (fromStep: number): string => {
      const rest = input.pages.slice(fromStep, fromStep + 6);
      if (rest.length === 0) return 'none';
      const suffix = input.pages.length - fromStep > 6 ? ', ...' : '';
      return rest.map((p) => `P${p}`).join(', ') + suffix;
    };

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      states: TileState[],
      pointers: ArrayPointer[],
      fromStep: number,
      requestLabel: string,
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'array',
          values: tileValues(fromStep),
          states,
          pointers,
          aux: [
            { label: 'Request', value: requestLabel },
            { label: 'Upcoming', value: upcomingPreview(fromStep) },
            { label: 'Faults', value: String(faults), tone: faults > 0 ? 'highlight' : 'default' },
            { label: 'Hits', value: String(hits), tone: hits > 0 ? 'good' : 'default' },
          ],
        },
      });
    };

    pushStep(
      'Initialize Empty RAM Frames',
      `Allocate ${k} empty physical frames. Each tile displays Page:+StepsUntilNextUse (or inf if never needed again).`,
      1,
      frames.map(() => 'idle'),
      [{ index: 0, label: 'free', tone: 'sky' }],
      0,
      `0 / ${input.pages.length}`,
    );

    for (let i = 0; i < input.pages.length; i++) {
      const page = input.pages[i];
      const nextStep = i + 1;
      const reqLabel = `P${page} (${i + 1}/${input.pages.length})`;
      const hitIdx = frames.indexOf(page);

      if (hitIdx !== -1) {
        hits += 1;
        const states: TileState[] = frames.map((_, idx) => (idx === hitIdx ? 'found' : 'idle'));
        pushStep(
          `Page Hit: P${page} in F${hitIdx}`,
          `P${page} is already sitting in frame ${hitIdx}, so no eviction is needed. Refresh lookahead distances for the remaining stream.`,
          3,
          states,
          [{ index: hitIdx, label: 'hit', tone: 'mint' }],
          nextStep,
          reqLabel,
        );
        continue;
      }

      faults += 1;
      const freeIdx = frames.indexOf(null);

      if (freeIdx !== -1) {
        frames[freeIdx] = page;
        const states: TileState[] = frames.map((_, idx) => (idx === freeIdx ? 'active' : 'idle'));
        pushStep(
          `Cold Miss: Load P${page} into F${freeIdx}`,
          `P${page} is missing and frame ${freeIdx} is still empty. Place P${page} in F${freeIdx} without evicting anything.`,
          5,
          states,
          [{ index: freeIdx, label: 'loaded', tone: 'sky' }],
          nextStep,
          reqLabel,
        );
        continue;
      }

      let victimIdx = 0;
      let farthestNext = -1;
      for (let slot = 0; slot < k; slot++) {
        const resident = frames[slot]!;
        const nextAt = nextUseIndex(input.pages, nextStep, resident);
        const rank = nextAt === null ? Infinity : nextAt;
        if (rank > farthestNext) {
          farthestNext = rank;
          victimIdx = slot;
        }
      }

      const evictedPage = frames[victimIdx]!;
      const victimDist = farthestNext === Infinity ? null : farthestNext - i;
      const distText = victimDist === null ? 'never needed again (inf)' : `not needed for +${victimDist} steps`;
      evictions.push({ page: evictedPage, replacedBy: page, nextDistance: victimDist });

      const compareStates: TileState[] = frames.map((_, idx) =>
        idx === victimIdx ? 'rejected' : 'compare',
      );
      pushStep(
        `Evict Farthest Use: P${evictedPage} at F${victimIdx}`,
        `RAM is full on fault for P${page}. P${evictedPage} in frame ${victimIdx} is ${distText}, farther away than any other resident page, so evict it first.`,
        6,
        compareStates,
        [{ index: victimIdx, label: victimDist === null ? 'inf' : `+${victimDist}`, tone: 'peach' }],
        nextStep,
        reqLabel,
      );

      frames[victimIdx] = page;
      const loadStates: TileState[] = frames.map((_, idx) => (idx === victimIdx ? 'active' : 'idle'));
      pushStep(
        `Replace F${victimIdx} with P${page}`,
        `Slot ${victimIdx} is free after dropping P${evictedPage}. Load P${page} into frame ${victimIdx} and note its next future request.`,
        7,
        loadStates,
        [{ index: victimIdx, label: 'loaded', tone: 'sky' }],
        nextStep,
        reqLabel,
      );
    }

    pushStep(
      'Optimal Paging Complete',
      `Finished all ${input.pages.length} requests with ${faults} page faults and ${hits} hits—the lowest fault count possible for ${k} frames.`,
      2,
      frames.map((page) => (page === null ? 'muted' : 'found')),
      [],
      input.pages.length,
      'done',
    );

    return {
      steps,
      output: {
        faults,
        hits,
        finalFrames: frames.map((p) => p ?? -1),
        evictions,
      },
    };
  },
};
