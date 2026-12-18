import type { AnimationStep, ArrayPointer, AuxItem, ProblemDefinition, TileState } from '../../engine/types';

export interface BloomFilterInput {
  size: number;
  inserts: string[];
  queries: string[];
}

export interface BloomQueryResult {
  key: string;
  indices: [number, number];
  mayContain: boolean;
  actuallyInserted: boolean;
  outcome: 'true-positive' | 'false-positive' | 'true-negative';
}

export interface BloomFilterOutput {
  bits: number[];
  setCount: number;
  falsePositives: number;
  results: BloomQueryResult[];
}

const PSEUDOCODE = [
  'bits = [0] * m',
  'insert(key):',
  '  for pos in [h1(key), h2(key)]:',
  '    bits[pos] = 1',
  'mightContain(key):',
  '  for pos in [h1(key), h2(key)]:',
  '    if bits[pos] == 0: return false  // definitely absent',
  '  return true  // probably present',
];

function hashKey(key: string, seed: number, mult: number, m: number, weighted: boolean): number {
  let h = seed;
  for (let i = 0; i < key.length; i++) {
    h = (h * mult + key.charCodeAt(i) * (weighted ? i + 1 : 1)) % m;
  }
  return h;
}

function probeFor(key: string, m: number) {
  const h1 = hashKey(key, 0, 31, m, false);
  const h2 = hashKey(key, 7, 17, m, true);
  const uniquePos = h1 === h2 ? [h1] : [h1, h2];
  const pointers: ArrayPointer[] = [
    { index: h1, label: 'h1', tone: 'sky' },
    { index: h2, label: 'h2', tone: 'peach' },
  ];
  return { h1, h2, uniquePos, pointers };
}

export const bloomFilterBits: ProblemDefinition<BloomFilterInput, BloomFilterOutput> = {
  slug: 'bloom-filter-bits',
  title: 'Bloom Filter Bit Array',
  hook: 'Pack membership checks into a compact bit strip where 0 means definitely absent, while 1 bits can collide into false positives.',
  course: 'databases',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Databases use a Bloom filter in front of disk tables to skip pointless lookups. Instead of storing full keys, each insert hashes the key twice and flips those two bits to 1. On lookup, finding even a single 0 bit proves the key was never written—because an insert would have flipped it—whereas seeing all 1s only means the key is probably there, since earlier inserts may have painted those same bits.',
  timeComplexity: 'O(k) per op',
  spaceComplexity: 'O(m) bits',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'false-positive-trap',
      label: 'Collision False Positive (8 bits)',
      input: { size: 8, inserts: ['cat', 'dog'], queries: ['dog', 'owl', 'fox'] },
    },
    {
      id: 'clean-miss-check',
      label: 'Early-Stop True Negatives (10 bits)',
      input: { size: 10, inserts: ['cat', 'nut'], queries: ['cat', 'ham', 'egg'] },
    },
    {
      id: 'crowded-filter',
      label: 'Overlapping Writes (8 bits)',
      input: { size: 8, inserts: ['cat', 'dog', 'oat', 'jam'], queries: ['oat', 'fox', 'eel'] },
    },
  ],
  generate(input) {
    const m = input.size;
    const bits: number[] = Array.from({ length: m }, () => 0);
    const insertedSet = new Set<string>();
    const results: BloomQueryResult[] = [];
    const steps: AnimationStep[] = [];
    let falsePositives = 0;

    const countSet = () => bits.reduce((acc, b) => acc + b, 0);
    const baseStates = (setTone: TileState = 'muted'): TileState[] => bits.map((b) => (b === 1 ? setTone : 'idle'));

    const pushStep = (title: string, caption: string, codeLine: number, states: TileState[], pointers: ArrayPointer[], aux: AuxItem[]) => {
      steps.push({ title, caption, codeLine, scene: { kind: 'array', values: [...bits], states, pointers, aux } });
    };

    pushStep(
      `Allocate ${m}-Bit Filter`,
      `Start with ${m} zeroed bits. Two hashes (h1, h2) will map each key onto slots 0..${m - 1}.`,
      1,
      bits.map(() => 'idle'),
      [],
      [{ label: 'Phase', value: 'Init' }, { label: 'Set Bits', value: `0/${m}` }],
    );

    for (const key of input.inserts) {
      const { h1, h2, uniquePos, pointers } = probeFor(key, m);
      const probeStates = baseStates();
      for (const pos of uniquePos) probeStates[pos] = bits[pos] === 1 ? 'compare' : 'active';
      pushStep(
        `Hash Insert "${key}" -> [${h1}, ${h2}]`,
        `Compute h1("${key}") = ${h1} and h2("${key}") = ${h2}. Check which bits are still 0 before stamping them to 1.`,
        3,
        probeStates,
        pointers,
        [{ label: 'Insert', value: key, tone: 'highlight' }, { label: 'Hashes', value: `${h1}, ${h2}` }, { label: 'Set Bits', value: `${countSet()}/${m}` }],
      );

      const flipped: number[] = [];
      const reused: number[] = [];
      for (const pos of uniquePos) {
        (bits[pos] === 0 ? flipped : reused).push(pos);
        bits[pos] = 1;
      }
      insertedSet.add(key);

      const setStates = baseStates();
      for (const pos of uniquePos) setStates[pos] = 'found';
      const detail =
        reused.length === 0
          ? `Flip bit${flipped.length > 1 ? 's' : ''} [${flipped.join(', ')}] from 0 to 1.`
          : flipped.length === 0
            ? `Bit${reused.length > 1 ? 's' : ''} [${reused.join(', ')}] already held 1, so no new bits change.`
            : `Flip [${flipped.join(', ')}] to 1; [${reused.join(', ')}] already held 1 from an earlier key.`;
      pushStep(
        `Stamp Bits for "${key}"`,
        `${detail} Every future lookup for "${key}" is guaranteed to see 1s at [${h1}, ${h2}].`,
        4,
        setStates,
        pointers,
        [{ label: 'Insert', value: key, tone: 'good' }, { label: 'Hashes', value: `${h1}, ${h2}` }, { label: 'Set Bits', value: `${countSet()}/${m}` }],
      );
    }

    for (const key of input.queries) {
      const { h1, h2, uniquePos, pointers } = probeFor(key, m);
      const checkStates = baseStates();
      for (const pos of uniquePos) checkStates[pos] = 'compare';
      pushStep(
        `Query "${key}" at [${h1}, ${h2}]`,
        `Look up h1("${key}") = ${h1} and h2("${key}") = ${h2} without touching disk storage.`,
        6,
        checkStates,
        pointers,
        [{ label: 'Query', value: key, tone: 'highlight' }, { label: 'Hashes', value: `${h1}, ${h2}` }, { label: 'Verdict', value: 'Checking' }],
      );

      const zeroPos = uniquePos.find((pos) => bits[pos] === 0);
      const mayContain = zeroPos === undefined;
      const actuallyInserted = insertedSet.has(key);
      const outcome: BloomQueryResult['outcome'] = !mayContain ? 'true-negative' : actuallyInserted ? 'true-positive' : 'false-positive';
      if (outcome === 'false-positive') falsePositives += 1;
      results.push({ key, indices: [h1, h2], mayContain, actuallyInserted, outcome });

      const verdictStates = baseStates();
      for (const pos of uniquePos) verdictStates[pos] = bits[pos] === 1 ? 'found' : 'rejected';
      const title =
        outcome === 'true-negative'
          ? `"${key}" Definitely Absent`
          : outcome === 'true-positive'
            ? `"${key}" Probably Present`
            : `"${key}" False Positive!`;
      const caption =
        outcome === 'true-negative'
          ? `Bit ${zeroPos} is still 0. Since inserting "${key}" would have set bit ${zeroPos} to 1, "${key}" is guaranteed absent—disk read skipped.`
          : outcome === 'true-positive'
            ? `Both bits [${h1}, ${h2}] read 1, matching "${key}"'s earlier insert. Confirm against the backing table.`
            : `Both bits [${h1}, ${h2}] are 1, so the filter reports "probably present"—even though "${key}" was never inserted! Earlier keys set those bits.`;

      pushStep(title, caption, outcome === 'true-negative' ? 7 : 8, verdictStates, pointers, [
        { label: 'Query', value: key },
        { label: 'Outcome', value: outcome, tone: outcome === 'false-positive' ? 'highlight' : 'good' },
        { label: 'False Positives', value: String(falsePositives) },
      ]);
    }

    pushStep(
      'Filter Workload Complete',
      `Set ${countSet()} of ${m} bits across ${input.inserts.length} inserts and answered ${input.queries.length} queries with ${falsePositives} false positive(s).`,
      8,
      baseStates('found'),
      [],
      [
        { label: 'Set Bits', value: `${countSet()}/${m}`, tone: 'good' },
        { label: 'False Positives', value: String(falsePositives), tone: falsePositives > 0 ? 'highlight' : 'good' },
      ],
    );

    return { steps, output: { bits, setCount: countSet(), falsePositives, results } };
  },
};
