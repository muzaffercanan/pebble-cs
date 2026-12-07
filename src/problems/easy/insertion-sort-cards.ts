import type { AnimationStep, ProblemDefinition, TileState } from '../../engine/types';

export interface InsertionSortInput {
  cards: number[];
}

export const insertionSortCards: ProblemDefinition<InsertionSortInput, number[]> = {
  slug: 'insertion-sort-cards',
  title: 'Insertion Sort (Playing Cards)',
  hook: 'Slide each newly drawn card left until every card to its left is smaller.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Treat the left side of the row like a sorted hand of cards. Each turn, pick the next unsorted card as your key, scoot larger sorted cards one slot right to open a gap, and drop the key into that gap.',
  timeComplexity: 'O(n^2) worst, O(n) nearly sorted',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'for i = 1 to cards.length - 1:',
    '  key = cards[i]; j = i - 1',
    '  while j >= 0 and cards[j] > key:',
    '    cards[j + 1] = cards[j]',
    '    j -= 1',
    '  cards[j + 1] = key',
  ],
  presets: [
    {
      id: 'shuffled',
      label: 'Shuffled Hand',
      input: { cards: [7, 3, 9, 2, 5] },
    },
    {
      id: 'nearly-sorted',
      label: 'Almost Sorted',
      input: { cards: [1, 4, 3, 6, 8, 7] },
    },
    {
      id: 'reversed',
      label: 'Reversed Stack',
      input: { cards: [9, 6, 4, 2] },
    },
  ],
  generate(input) {
    const arr = [...input.cards];
    const steps: AnimationStep[] = [];
    let shifts = 0;

    const makeStates = (
      sortedEnd: number,
      activeIdx?: number,
      compareIdx?: number,
    ): TileState[] =>
      arr.map((_, idx) => {
        if (idx === activeIdx) return 'active';
        if (idx === compareIdx) return 'compare';
        if (idx <= sortedEnd) return 'found';
        return 'idle';
      });

    steps.push({
      title: 'First card forms a sorted hand of one',
      caption: `Start with ${arr[0]} at index 0. A single card is always sorted on its own, so our sorted left hand begins at [0..0].`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: [...arr],
        states: makeStates(0),
        pointers: [{ index: 0, label: 'sorted', tone: 'mint' }],
        aux: [
          { label: 'Sorted Prefix', value: '1 card' },
          { label: 'Shifts', value: '0' },
        ],
      },
    });

    for (let i = 1; i < arr.length; i++) {
      const key = arr[i];
      let j = i - 1;

      steps.push({
        title: `Pick up key card ${key} at [${i}]`,
        caption: `Draw ${key} from the unsorted pile. We will slide it left into [0..${i}] until the card to its left is <= ${key}.`,
        codeLine: 2,
        scene: {
          kind: 'array',
          values: [...arr],
          states: makeStates(i - 1, i),
          pointers: [
            { index: i, label: 'key', tone: 'peach' },
            { index: j, label: 'j', tone: 'sky' },
          ],
          aux: [
            { label: 'Key', value: String(key), tone: 'highlight' },
            { label: 'Shifts', value: String(shifts) },
          ],
        },
      });

      while (j >= 0 && arr[j] > key) {
        const moved = arr[j];
        arr[j + 1] = moved;
        arr[j] = key;
        shifts += 1;

        steps.push({
          title: `Scoot ${moved} right past ${key}`,
          caption: `Because ${moved} > ${key}, ${moved} belongs to the right of our key. Shift ${moved} into [${j + 1}] to open room on the left.`,
          codeLine: 4,
          scene: {
            kind: 'array',
            values: [...arr],
            states: makeStates(i, j, j + 1),
            pointers: [
              { index: j, label: 'key', tone: 'peach' },
              { index: j + 1, label: 'shifted', tone: 'sky' },
            ],
            aux: [
              { label: 'Key', value: String(key), tone: 'highlight' },
              { label: 'Shifts', value: String(shifts) },
            ],
          },
        });

        j -= 1;
      }

      if (j >= 0) {
        steps.push({
          title: `Stop at ${arr[j]} <= ${key}`,
          caption: `${arr[j]} at [${j}] is not larger than ${key}, and everything left of [${j}] is even smaller. Slot [${j + 1}] is the exact spot for ${key}.`,
          codeLine: 3,
          scene: {
            kind: 'array',
            values: [...arr],
            states: makeStates(i, j + 1, j),
            pointers: [
              { index: j, label: 'j', tone: 'sky' },
              { index: j + 1, label: 'slot', tone: 'mint' },
            ],
            aux: [
              { label: 'Key', value: String(key), tone: 'highlight' },
              { label: 'Shifts', value: String(shifts) },
            ],
          },
        });
      }

      arr[j + 1] = key;

      steps.push({
        title: `Lock ${key} at [${j + 1}]`,
        caption: `Sorted prefix grows to [0..${i}]: [${arr.slice(0, i + 1).join(', ')}].`,
        codeLine: 6,
        scene: {
          kind: 'array',
          values: [...arr],
          states: makeStates(i),
          pointers: [{ index: j + 1, label: 'placed', tone: 'mint' }],
          aux: [
            { label: 'Sorted Prefix', value: `${i + 1} cards`, tone: 'good' },
            { label: 'Shifts', value: String(shifts) },
          ],
        },
      });
    }

    steps.push({
      title: 'Entire hand sorted',
      caption: `All ${arr.length} cards sit in non-decreasing order after ${shifts} shifts.`,
      codeLine: 6,
      scene: {
        kind: 'array',
        values: [...arr],
        states: arr.map(() => 'found'),
        aux: [
          { label: 'Sorted', value: arr.join(', '), tone: 'good' },
          { label: 'Total Shifts', value: String(shifts), tone: 'highlight' },
        ],
      },
    });

    return { steps, output: arr };
  },
};
