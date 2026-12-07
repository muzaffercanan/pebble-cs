import type { AnimationStep, ProblemDefinition, TileState } from '../../engine/types';

export interface LruPageInput {
  pages: number[];
  capacity: number;
}

export interface LruPageOutput {
  faults: number;
  hits: number;
  finalFrames: number[];
}

export const lruPageReplacement: ProblemDefinition<LruPageInput, LruPageOutput> = {
  slug: 'lru-page-replacement',
  title: 'OS LRU Page Replacement',
  hook: 'When RAM fills up, evict the page that has sat untouched the longest.',
  course: 'operating-systems',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Think of RAM frames like a small desk holding open textbooks. Whenever the CPU asks for a page already on the desk, you slide that book to the front as the freshest one. When a missing page arrives and the desk is full, you put away the dusty book at the very back because programs tend to reuse what they touched recently.',
  timeComplexity: 'O(n * k)',
  spaceComplexity: 'O(k)',
  pseudocode: [
    'frames = []  // left = LRU, right = MRU',
    'for each page in requests:',
    '  if page in frames: hits += 1; move page to right',
    '  else:',
    '    faults += 1',
    '    if frames.length == capacity: evict frames[0]',
    '    append page to right of frames',
  ],
  presets: [
    {
      id: 'classic-3',
      label: '3 frames (mixed)',
      input: { pages: [7, 0, 1, 2, 0, 3, 0, 4], capacity: 3 },
    },
    {
      id: 'fits-ram',
      label: '3 frames (high hits)',
      input: { pages: [1, 2, 3, 2, 1, 3, 2], capacity: 3 },
    },
    {
      id: 'thrashing',
      label: '2 frames (thrashing)',
      input: { pages: [1, 2, 3, 1, 2, 3], capacity: 2 },
    },
  ],
  generate(input) {
    const { pages, capacity } = input;
    const steps: AnimationStep[] = [];
    const frames: number[] = [];
    const outcomes: ('hit' | 'fault')[] = [];
    let faults = 0;
    let hits = 0;

    const formatFrames = (list: number[]): string =>
      list.length === 0 ? '[empty]' : `[${list.join(', ')}]`;

    const buildStates = (activeIndex: number | null): TileState[] =>
      pages.map((_, idx) => {
        if (idx === activeIndex) return 'active';
        if (idx < outcomes.length) {
          return outcomes[idx] === 'hit' ? 'found' : 'rejected';
        }
        return 'idle';
      });

    steps.push({
      title: 'Empty RAM frames ready',
      caption: `Memory starts with ${capacity} empty frames. We will process ${pages.length} page requests from left to right.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: pages,
        states: buildStates(null),
        aux: [
          { label: 'RAM (LRU->MRU)', value: formatFrames(frames) },
          { label: 'Capacity', value: String(capacity) },
          { label: 'Faults / Hits', value: '0 / 0' },
        ],
      },
    });

    for (let i = 0; i < pages.length; i += 1) {
      const page = pages[i];
      const existingIdx = frames.indexOf(page);

      if (existingIdx !== -1) {
        frames.splice(existingIdx, 1);
        frames.push(page);
        hits += 1;
        outcomes.push('hit');

        steps.push({
          title: `Page ${page} is a cache hit`,
          caption: `Page ${page} is already in RAM. Slide it to the MRU end so it stays protected from eviction.`,
          codeLine: 3,
          scene: {
            kind: 'array',
            values: pages,
            states: buildStates(i),
            pointers: [{ index: i, label: 'hit', tone: 'mint' }],
            aux: [
              { label: 'RAM (LRU->MRU)', value: formatFrames(frames), tone: 'good' },
              { label: 'Event', value: `HIT (${page})`, tone: 'good' },
              { label: 'Faults / Hits', value: `${faults} / ${hits}` },
            ],
          },
        });
      } else {
        faults += 1;
        let evicted: number | null = null;
        if (frames.length === capacity) {
          evicted = frames.shift() ?? null;
        }
        frames.push(page);
        outcomes.push('fault');

        steps.push({
          title:
            evicted === null
              ? `Page fault: load ${page}`
              : `Page fault: evict ${evicted}, load ${page}`,
          caption:
            evicted === null
              ? `Page ${page} is missing from RAM, so the OS loads it into a free frame at the MRU end.`
              : `RAM is full, so the OS evicts LRU page ${evicted} from the front and loads page ${page} at the MRU end.`,
          codeLine: evicted === null ? 7 : 6,
          scene: {
            kind: 'array',
            values: pages,
            states: buildStates(i),
            pointers: [{ index: i, label: 'fault', tone: 'peach' }],
            aux: [
              { label: 'RAM (LRU->MRU)', value: formatFrames(frames), tone: 'highlight' },
              {
                label: 'Event',
                value: evicted === null ? `LOAD ${page}` : `EVICT ${evicted} -> ${page}`,
                tone: 'highlight',
              },
              { label: 'Faults / Hits', value: `${faults} / ${hits}` },
            ],
          },
        });
      }
    }

    steps.push({
      title: `Finished with ${faults} page faults`,
      caption: `Processed all ${pages.length} requests: ${hits} hits and ${faults} faults. Final RAM order (LRU to MRU) is ${formatFrames(frames)}.`,
      codeLine: 7,
      scene: {
        kind: 'array',
        values: pages,
        states: buildStates(null),
        aux: [
          { label: 'RAM (LRU->MRU)', value: formatFrames(frames), tone: 'good' },
          { label: 'Faults', value: String(faults), tone: 'highlight' },
          { label: 'Hits', value: String(hits), tone: 'good' },
        ],
      },
    });

    return {
      steps,
      output: { faults, hits, finalFrames: [...frames] },
    };
  },
};
