import type {
  AnimationStep,
  ArrayPointer,
  AuxItem,
  ProblemDefinition,
  TileState,
} from '../../engine/types';

export interface RabinKarpInput {
  text: string;
  pattern: string;
  base: number;
  mod: number;
}

export interface RabinKarpOutput {
  patternHash: number;
  matches: number[];
  spuriousHits: number;
}

const charVal = (ch: string): number => ch.charCodeAt(0) - 64;

const posMod = (val: number, mod: number): number => ((val % mod) + mod) % mod;

export const rabinKarpRollingHash: ProblemDefinition<
  RabinKarpInput,
  RabinKarpOutput
> = {
  slug: 'rabin-karp-rolling-hash',
  title: 'Rabin-Karp Rolling Hash',
  hook: 'Slide a fingerprint window across the text in O(1) per hop—drop the outgoing letter, shift, and fold in the incoming letter.',
  course: 'theory',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Checking every window letter-by-letter wastes work comparing overlapping characters. Treat each m-letter slice as a base-B number modulo Q instead. When the window slides right by one slot, subtract the outgoing letter’s weight, multiply by B, and add the incoming letter—only verifying characters when fingerprints tie.',
  timeComplexity: 'O(n + m) avg',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'h = (base ** (m - 1)) % mod',
    'pHash = hash(pattern); wHash = hash(text[0..m-1])',
    'for i = 0 to n - m:',
    '  if wHash == pHash:',
    '    if text[i..i+m-1] == pattern: matches.push(i)',
    '  if i < n - m:',
    '    wHash = ((wHash - text[i]*h) * base + text[i+m]) % mod',
  ],
  presets: [
    {
      id: 'spurious-and-match',
      label: 'Collision + Match',
      input: { text: 'BADABABC', pattern: 'ABC', base: 10, mod: 13 },
    },
    {
      id: 'overlapping-matches',
      label: 'Overlapping Hits',
      input: { text: 'ABABABA', pattern: 'ABA', base: 10, mod: 13 },
    },
    {
      id: 'no-match-scan',
      label: 'No Match Scan',
      input: { text: 'CBADBC', pattern: 'DCA', base: 10, mod: 13 },
    },
  ],
  generate(input) {
    const { text, pattern, base, mod } = input;
    const n = text.length;
    const m = pattern.length;
    const chars = text.split('');
    const steps: AnimationStep[] = [];
    const matches: number[] = [];
    let spuriousHits = 0;

    let highPow = 1;
    for (let k = 0; k < m - 1; k++) {
      highPow = posMod(highPow * base, mod);
    }

    let pHash = 0;
    let wHash = 0;
    for (let k = 0; k < m; k++) {
      pHash = posMod(pHash * base + charVal(pattern[k]), mod);
      wHash = posMod(wHash * base + charVal(text[k]), mod);
    }

    const windowStates = (
      start: number,
      mode: 'idle' | 'check' | 'match' | 'spurious' | 'roll' | 'done',
      matchedIndices?: Set<number>,
    ): TileState[] =>
      chars.map((_, idx) => {
        if (mode === 'done' && matchedIndices) {
          return matchedIndices.has(idx) ? 'found' : 'muted';
        }
        if (mode === 'roll') {
          if (idx === start) return 'rejected';
          if (idx === start + m) return 'active';
          if (idx > start && idx < start + m) return 'compare';
          return 'idle';
        }
        if (idx >= start && idx < start + m) {
          if (mode === 'match') return 'found';
          if (mode === 'spurious') return 'rejected';
          if (mode === 'check') return 'compare';
          return 'active';
        }
        return 'idle';
      });

    const windowPointers = (start: number, rollNext = false): ArrayPointer[] =>
      rollNext
        ? [
            { index: start, label: `-${text[start]}`, tone: 'peach' },
            { index: start + m, label: `+${text[start + m]}`, tone: 'mint' },
          ]
        : [
            { index: start, label: 'L', tone: 'sky' },
            { index: start + m - 1, label: 'R', tone: 'mint' },
          ];

    const buildAux = (
      currentHash: number,
      toneHash: AuxItem['tone'] = 'default',
      done = false,
    ): AuxItem[] => [
      { label: `Pattern (${pattern})`, value: `hash = ${pHash}` },
      { label: 'Window Hash', value: `${currentHash} (mod ${mod})`, tone: toneHash },
      {
        label: 'Matches',
        value: matches.length > 0 ? matches.join(', ') : 'none',
        tone: done && matches.length > 0 ? 'good' : 'default',
      },
      { label: 'Collisions', value: String(spuriousHits) },
    ];

    steps.push({
      title: `Seed fingerprints (pHash=${pHash}, wHash=${wHash})`,
      caption: `Using A=1..Z=26, base ${base}, mod ${mod} (h = ${highPow}). Pattern "${pattern}" hashes to ${pHash}; first window "${text.slice(0, m)}" hashes to ${wHash}.`,
      codeLine: 2,
      scene: {
        kind: 'array',
        values: chars,
        states: windowStates(0, 'idle'),
        pointers: windowPointers(0),
        aux: buildAux(wHash, 'highlight'),
      },
    });

    for (let i = 0; i <= n - m; i++) {
      const slice = text.slice(i, i + m);

      if (wHash === pHash) {
        if (slice === pattern) {
          matches.push(i);
          steps.push({
            title: `Hash tie & match at index ${i}`,
            caption: `wHash (${wHash}) == pHash (${pHash}), so verify characters: "${slice}" equals "${pattern}". Record match at index ${i}.`,
            codeLine: 5,
            scene: {
              kind: 'array',
              values: chars,
              states: windowStates(i, 'match'),
              pointers: windowPointers(i),
              aux: buildAux(wHash, 'good'),
            },
          });
        } else {
          spuriousHits += 1;
          steps.push({
            title: `Spurious hit at index ${i} ("${slice}")`,
            caption: `wHash (${wHash}) ties pHash (${pHash}) modulo ${mod}, but "${slice}" != "${pattern}". Direct check rejects this hash collision.`,
            codeLine: 4,
            scene: {
              kind: 'array',
              values: chars,
              states: windowStates(i, 'spurious'),
              pointers: windowPointers(i),
              aux: buildAux(wHash, 'highlight'),
            },
          });
        }
      } else {
        steps.push({
          title: `Skip index ${i} (${wHash} != ${pHash})`,
          caption: `Window "${slice}" has hash ${wHash} != ${pHash}, so it cannot match "${pattern}"—skip character comparison.`,
          codeLine: 4,
          scene: {
            kind: 'array',
            values: chars,
            states: windowStates(i, 'check'),
            pointers: windowPointers(i),
            aux: buildAux(wHash),
          },
        });
      }

      if (i < n - m) {
        const outCh = text[i];
        const inCh = text[i + m];
        const nextHash = posMod(
          (wHash - charVal(outCh) * highPow) * base + charVal(inCh),
          mod,
        );
        steps.push({
          title: `Roll window: drop '${outCh}', add '${inCh}' -> ${nextHash}`,
          caption: `Subtract ${outCh}(${charVal(outCh)})*${highPow}, multiply by ${base}, and add ${inCh}(${charVal(inCh)}) mod ${mod} to get wHash = ${nextHash} in O(1).`,
          codeLine: 7,
          scene: {
            kind: 'array',
            values: chars,
            states: windowStates(i, 'roll'),
            pointers: windowPointers(i, true),
            aux: buildAux(nextHash, 'highlight'),
          },
        });
        wHash = nextHash;
      }
    }

    const matchedIndices = new Set<number>();
    for (const start of matches) {
      for (let k = 0; k < m; k++) matchedIndices.add(start + k);
    }

    steps.push({
      title:
        matches.length > 0
          ? `Found ${matches.length} match${matches.length === 1 ? '' : 'es'}`
          : 'Scan complete — no match',
      caption:
        matches.length > 0
          ? `Finished in ${n - m + 1} windows with ${spuriousHits} collision(s). Matches start at [${matches.join(', ')}].`
          : `Checked all ${n - m + 1} windows with ${spuriousHits} collision(s); "${pattern}" does not appear in "${text}".`,
      codeLine: 3,
      scene: {
        kind: 'array',
        values: chars,
        states: windowStates(0, 'done', matchedIndices),
        aux: buildAux(wHash, matches.length > 0 ? 'good' : 'default', true),
      },
    });

    return {
      steps,
      output: { patternHash: pHash, matches, spuriousHits },
    };
  },
};
