import type {
  AnimationStep,
  ArrayPointer,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface DoubleHashingInput {
  tableSize: number;
  stepMod: number;
  keys: number[];
}

export interface DoubleHashingOutput {
  slots: (number | null)[];
  totalProbes: number;
  placements: Record<number, number>;
}

function renderSlots(slots: (number | null)[]): (number | string)[] {
  return slots.map((val) => (val === null ? '·' : val));
}

export const doubleHashingProbe: ProblemDefinition<
  DoubleHashingInput,
  DoubleHashingOutput
> = {
  slug: 'double-hashing-probe',
  title: 'Hash Table Double Hashing',
  hook: 'When a slot is taken, compute a key-specific stride with a second hash so colliding keys leap in different rhythms.',
  course: 'databases',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Linear probing piles colliding keys into one contiguous block, and even fixed step sizes send two keys from the same home slot down the same trail. Double hashing computes a second hash stride = r - (key mod r) as each key\'s personal jump size. Because stride stays between 1 and r < m with prime m, it never hits 0 and is coprime to m, letting every colliding key hop along its own orbit.',
  timeComplexity: 'O(1) avg, O(m) worst',
  spaceComplexity: 'O(m)',
  pseudocode: [
    'table ← array of m empty slots',
    'for each key in keys:',
    '  h1 ← key mod m;  stride ← r - (key mod r)',
    '  idx ← h1',
    '  while table[idx] is occupied:',
    '    idx ← (idx + stride) mod m',
    '  table[idx] ← key',
  ],
  presets: [
    {
      id: 'stride-split',
      label: 'Same Home, Different Stride (m=7, r=5)',
      input: { tableSize: 7, stepMod: 5, keys: [14, 21, 7, 12, 5] },
    },
    {
      id: 'wrap-strides',
      label: 'Wrap-Around Orbits (m=7, r=5)',
      input: { tableSize: 7, stepMod: 5, keys: [10, 17, 24, 31, 52] },
    },
    {
      id: 'dense-11',
      label: 'Prime Table Spread (m=11, r=7)',
      input: { tableSize: 11, stepMod: 7, keys: [22, 33, 44, 15, 26, 48] },
    },
  ],
  generate(input) {
    const m = input.tableSize;
    const r = input.stepMod;
    const slots: (number | null)[] = Array(m).fill(null);
    const placements: Record<number, number> = {};
    const steps: AnimationStep[] = [];
    let totalProbes = 0;

    const baseStates = (): TileState[] =>
      slots.map((val) => (val === null ? 'idle' : 'muted'));

    steps.push({
      title: 'Initialize Empty Hash Table',
      caption: `Allocate ${m} empty slots (0..${m - 1}). Primary hash h1 = key mod ${m}; secondary stride = ${r} - (key mod ${r}).`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: renderSlots(slots),
        states: Array<TileState>(m).fill('idle'),
        aux: [
          { label: 'Table Size (m)', value: String(m) },
          { label: 'Step Prime (r)', value: String(r) },
          { label: 'Total Probes', value: '0' },
        ],
      },
    });

    for (const key of input.keys) {
      const home = ((key % m) + m) % m;
      const stride = r - (((key % r) + r) % r);
      let idx = home;
      let probes = 1;
      totalProbes += 1;

      const startStates = baseStates();
      startStates[idx] = slots[idx] === null ? 'active' : 'rejected';

      steps.push({
        title: `Hash ${key}: h1=${home}, stride=${stride}`,
        caption: `Compute h1 = ${key} mod ${m} = ${home} and stride = ${r} - (${key} mod ${r}) = ${stride}. ${
          slots[home] === null
            ? `Slot ${home} is empty on the first check.`
            : `Slot ${home} holds ${slots[home]}, so jump forward by stride ${stride}.`
        }`,
        codeLine: 4,
        scene: {
          kind: 'array',
          values: renderSlots(slots),
          states: startStates,
          pointers: [{ index: home, label: 'home', tone: 'sky' }],
          aux: [
            { label: 'Key', value: String(key), tone: 'highlight' },
            { label: 'Stride (h2)', value: String(stride), tone: 'highlight' },
            { label: 'Probes', value: String(probes) },
            { label: 'Total Probes', value: String(totalProbes) },
          ],
        },
      });

      let guard = 0;
      while (slots[idx] !== null && guard < m) {
        const prev = idx;
        idx = (idx + stride) % m;
        probes += 1;
        totalProbes += 1;
        guard += 1;

        const wrapped = prev + stride >= m;
        const probeStates = baseStates();
        probeStates[prev] = 'rejected';
        probeStates[idx] = slots[idx] === null ? 'active' : 'rejected';
        const pointers: ArrayPointer[] = [
          { index: home, label: 'home', tone: 'sky' },
          { index: idx, label: `+${stride}`, tone: 'peach' },
        ];

        steps.push({
          title: wrapped
            ? `Jump +${stride} & Wrap to Slot ${idx}`
            : `Jump +${stride} to Slot ${idx}`,
          caption: `${
            wrapped
              ? `(${prev} + ${stride}) mod ${m} wraps past the end to slot ${idx}.`
              : `Slot ${prev} is occupied, so add stride ${stride} to land on slot ${idx}.`
          } ${
            slots[idx] === null
              ? `Slot ${idx} is open.`
              : `Slot ${idx} already holds ${slots[idx]}, so hop by ${stride} again.`
          }`,
          codeLine: 6,
          scene: {
            kind: 'array',
            values: renderSlots(slots),
            states: probeStates,
            pointers,
            aux: [
              { label: 'Key', value: String(key), tone: 'highlight' },
              { label: 'Stride (h2)', value: String(stride) },
              { label: 'Probes', value: String(probes), tone: 'highlight' },
              { label: 'Total Probes', value: String(totalProbes) },
            ],
          },
        });
      }

      if (slots[idx] === null) {
        slots[idx] = key;
        placements[key] = idx;
        const placedStates = baseStates();
        placedStates[idx] = 'found';

        steps.push({
          title: `Place ${key} at Slot ${idx}`,
          caption: `Seat key ${key} into slot ${idx} after ${probes} probe${
            probes === 1 ? '' : 's'
          } (home=${home}, stride=${stride}).`,
          codeLine: 7,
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
      title: 'All Keys Seated',
      caption: `Placed ${filledCount} of ${input.keys.length} keys using ${totalProbes} total probes across ${m} slots without linear clustering.`,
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
      output: { slots, totalProbes, placements },
    };
  },
};
