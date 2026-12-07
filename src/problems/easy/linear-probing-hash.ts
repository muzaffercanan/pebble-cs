import type {
  AnimationStep,
  ArrayPointer,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface LinearProbingInput {
  tableSize: number;
  keys: number[];
}

export interface LinearProbingOutput {
  slots: (number | null)[];
  totalProbes: number;
}

function renderSlots(slots: (number | null)[]): (number | string)[] {
  return slots.map((val) => (val === null ? '·' : val));
}

export const linearProbingHash: ProblemDefinition<
  LinearProbingInput,
  LinearProbingOutput
> = {
  slug: 'linear-probing-hash',
  title: 'Hash Table Linear Probing',
  hook: 'When a hash slot is already taken, step forward one slot at a time until an empty seat opens up.',
  course: 'databases',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Picture a circular row of parking spaces numbered 0 to m - 1. Each key hashes to its preferred spot (key mod m); if another car is already parked there, you roll forward one space at a time, wrapping past the end back to 0. Because both inserts and lookups follow the exact same linear walk, every key stays findable without extra linked lists.',
  timeComplexity: 'O(1) avg, O(n) worst',
  spaceComplexity: 'O(m)',
  pseudocode: [
    'table ← array of m empty slots',
    'for each key in keys:',
    '  idx ← key mod m',
    '  while table[idx] is occupied:',
    '    idx ← (idx + 1) mod m',
    '  table[idx] ← key',
    'return table',
  ],
  presets: [
    {
      id: 'collision-cluster',
      label: 'Primary Cluster (m=7)',
      input: { tableSize: 7, keys: [14, 21, 7, 10, 17] },
    },
    {
      id: 'wrap-around',
      label: 'Modulo Wrap-Around (m=6)',
      input: { tableSize: 6, keys: [5, 11, 17, 4] },
    },
    {
      id: 'clean-spread',
      label: 'Low Collision Spread (m=7)',
      input: { tableSize: 7, keys: [9, 15, 25, 4] },
    },
  ],
  generate(input) {
    const m = input.tableSize;
    const slots: (number | null)[] = Array(m).fill(null);
    const steps: AnimationStep[] = [];
    let totalProbes = 0;

    steps.push({
      title: 'Initialize Empty Hash Table',
      caption: `Allocate ${m} empty slots indexed 0 to ${m - 1}. Keys will hash with key mod ${m}.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: renderSlots(slots),
        states: Array<TileState>(m).fill('idle'),
        aux: [
          { label: 'Table Size', value: String(m) },
          { label: 'Keys Left', value: String(input.keys.length) },
          { label: 'Total Probes', value: '0' },
        ],
      },
    });

    for (let k = 0; k < input.keys.length; k++) {
      const key = input.keys[k];
      const home = ((key % m) + m) % m;
      let idx = home;
      let probes = 1;
      totalProbes += 1;

      const baseStates = (): TileState[] =>
        slots.map((val) => (val === null ? 'idle' : 'muted'));

      const startStates = baseStates();
      startStates[idx] = slots[idx] === null ? 'active' : 'rejected';

      const startPointers: ArrayPointer[] = [
        { index: home, label: 'home', tone: 'sky' },
      ];

      steps.push({
        title: `Hash Key ${key} to Slot ${home}`,
        caption: `Compute ${key} mod ${m} = ${home}. ${
          slots[home] === null
            ? `Slot ${home} is open on the first probe.`
            : `Slot ${home} already holds ${slots[home]}, causing a collision.`
        }`,
        codeLine: 3,
        scene: {
          kind: 'array',
          values: renderSlots(slots),
          states: startStates,
          pointers: startPointers,
          aux: [
            { label: 'Key', value: String(key), tone: 'highlight' },
            { label: 'Home Slot', value: String(home) },
            { label: 'Probes', value: String(probes) },
            { label: 'Total Probes', value: String(totalProbes) },
          ],
        },
      });

      let guard = 0;
      while (slots[idx] !== null && guard < m) {
        const prev = idx;
        idx = (idx + 1) % m;
        probes += 1;
        totalProbes += 1;
        guard += 1;

        const probeStates = baseStates();
        probeStates[prev] = 'rejected';
        probeStates[idx] = slots[idx] === null ? 'active' : 'rejected';

        const wrapped = idx === 0 && prev === m - 1;
        const pointers: ArrayPointer[] = [
          { index: home, label: 'home', tone: 'sky' },
          { index: idx, label: 'probe', tone: 'peach' },
        ];

        steps.push({
          title: wrapped
            ? `Wrap Around to Slot 0`
            : `Probe Next Slot ${idx}`,
          caption: wrapped
            ? `Slot ${prev} is occupied, so step past the end and wrap to slot 0. ${
                slots[idx] === null
                  ? 'Slot 0 is empty.'
                  : `Slot 0 holds ${slots[idx]}, so keep probing.`
              }`
            : `Slot ${prev} is occupied, so advance to slot ${idx}. ${
                slots[idx] === null
                  ? `Slot ${idx} is open.`
                  : `Slot ${idx} holds ${slots[idx]}, another collision.`
              }`,
          codeLine: 5,
          scene: {
            kind: 'array',
            values: renderSlots(slots),
            states: probeStates,
            pointers,
            aux: [
              { label: 'Key', value: String(key), tone: 'highlight' },
              { label: 'Home Slot', value: String(home) },
              { label: 'Probes', value: String(probes), tone: 'highlight' },
              { label: 'Total Probes', value: String(totalProbes) },
            ],
          },
        });
      }

      if (slots[idx] === null) {
        slots[idx] = key;
        const placedStates = baseStates();
        placedStates[idx] = 'found';

        steps.push({
          title: `Place ${key} at Slot ${idx}`,
          caption: `Store key ${key} in slot ${idx} after ${probes} probe${
            probes === 1 ? '' : 's'
          }.`,
          codeLine: 6,
          scene: {
            kind: 'array',
            values: renderSlots(slots),
            states: placedStates,
            pointers: [{ index: idx, label: 'placed', tone: 'mint' }],
            aux: [
              { label: 'Key', value: String(key), tone: 'good' },
              { label: 'Slot', value: String(idx), tone: 'good' },
              { label: 'Probes', value: String(probes) },
              { label: 'Total Probes', value: String(totalProbes) },
            ],
          },
        });
      }
    }

    const filledCount = slots.filter((v) => v !== null).length;
    steps.push({
      title: 'All Keys Inserted',
      caption: `Placed ${filledCount} of ${input.keys.length} keys using ${totalProbes} total probes across ${m} slots.`,
      codeLine: 7,
      scene: {
        kind: 'array',
        values: renderSlots(slots),
        states: slots.map((v) => (v === null ? 'idle' : 'found')),
        aux: [
          { label: 'Load Factor', value: `${filledCount}/${m}` },
          { label: 'Total Probes', value: String(totalProbes), tone: 'good' },
        ],
      },
    });

    return {
      steps,
      output: { slots, totalProbes },
    };
  },
};
