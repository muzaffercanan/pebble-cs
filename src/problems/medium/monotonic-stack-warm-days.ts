import type { AnimationStep, ProblemDefinition, TileState } from '../../engine/types';

export interface WarmDaysInput {
  temps: number[];
}

export type WarmDaysOutput = number[];

export const monotonicStackWarmDays: ProblemDefinition<WarmDaysInput, WarmDaysOutput> = {
  slug: 'monotonic-stack-warm-days',
  title: 'Next Warmer Day (Monotonic Stack)',
  hook: 'Park cooler days on a stack until a warmer forecast pops them all at once.',
  course: 'algorithms-dsa',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Imagine writing each day on a sticky note and stacking it face-up whenever today is no warmer than the note on top. The moment a warmer day arrives, you peel off every cooler note sitting on top and jot down how many days it waited. Each day is pushed once and popped at most once, turning a quadratic scan into linear work.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(n)',
  pseudocode: [
    'wait = array of 0s; stack = []',
    'for i = 0 to temps.length - 1:',
    '  while stack not empty and temps[i] > temps[stack.top]:',
    '    prev = stack.pop()',
    '    wait[prev] = i - prev',
    '  stack.push(i)',
    'return wait',
  ],
  presets: [
    {
      id: 'spring-week',
      label: 'Spring forecast',
      input: { temps: [73, 74, 75, 71, 69, 72, 76, 73] },
    },
    {
      id: 'heatwave',
      label: 'Late heatwave',
      input: { temps: [64, 62, 60, 61, 82] },
    },
    {
      id: 'cold-snap',
      label: 'Falling temps',
      input: { temps: [80, 76, 72, 68, 65] },
    },
  ],
  generate(input) {
    const { temps } = input;
    const n = temps.length;
    const labels = temps.map((t) => `${t}°`);
    const wait = new Array<number>(n).fill(0);
    const resolved = new Set<number>();
    const stack: number[] = [];
    const steps: AnimationStep[] = [];

    const formatStack = (): string =>
      stack.length === 0 ? '[]' : `[${stack.map((idx) => `${idx}:${temps[idx]}°`).join(', ')}]`;

    const buildStates = (activeIdx: number | null, poppedIdx: number | null): TileState[] =>
      temps.map((_, idx) => {
        if (idx === poppedIdx) return 'found';
        if (idx === activeIdx) return 'active';
        if (resolved.has(idx)) return 'found';
        if (stack.includes(idx)) return 'compare';
        return 'idle';
      });

    steps.push({
      title: 'Start with an empty waiting stack',
      caption: `Every day starts with wait = 0. We will scan ${n} temperatures and hold unresolved days in decreasing order.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: labels,
        states: buildStates(null, null),
        aux: [
          { label: 'Stack', value: '[]' },
          { label: 'Wait', value: `[${wait.join(', ')}]` },
        ],
      },
    });

    for (let i = 0; i < n; i += 1) {
      while (stack.length > 0 && temps[i] > temps[stack[stack.length - 1]]) {
        const prev = stack.pop()!;
        wait[prev] = i - prev;
        resolved.add(prev);

        steps.push({
          title: `Day ${i} (${temps[i]}°) warms day ${prev}`,
          caption: `${temps[i]}° beats ${temps[prev]}° on top of the stack. Pop day ${prev} and record wait[${prev}] = ${i} - ${prev} = ${wait[prev]} day(s).`,
          codeLine: 5,
          scene: {
            kind: 'array',
            values: labels,
            states: buildStates(i, prev),
            pointers: [
              { index: prev, label: 'pop', tone: 'mint' },
              { index: i, label: 'day', tone: 'sky' },
            ],
            aux: [
              { label: 'Stack', value: formatStack() },
              { label: 'Wait', value: `[${wait.join(', ')}]`, tone: 'good' },
            ],
          },
        });
      }

      stack.push(i);
      steps.push({
        title: `Push day ${i} (${temps[i]}°) onto stack`,
        caption: `No cooler days remain on top. Place day ${i} (${temps[i]}°) on the stack to wait for a future warmer day.`,
        codeLine: 6,
        scene: {
          kind: 'array',
          values: labels,
          states: buildStates(i, null),
          pointers: [{ index: i, label: 'push', tone: 'sky' }],
          aux: [
            { label: 'Stack', value: formatStack(), tone: 'highlight' },
            { label: 'Wait', value: `[${wait.join(', ')}]` },
          ],
        },
      });
    }

    steps.push({
      title: 'Forecast complete',
      caption:
        stack.length === 0
          ? `Every day found a warmer day ahead. Final wait counts: [${wait.join(', ')}].`
          : `Days still on the stack (${stack.join(', ')}) never see a warmer temperature, so their wait stays 0.`,
      codeLine: 7,
      scene: {
        kind: 'array',
        values: labels,
        states: temps.map((_, idx) => (resolved.has(idx) ? 'found' : 'muted')),
        aux: [
          { label: 'Unresolved', value: stack.length === 0 ? 'none' : stack.join(', ') },
          { label: 'Wait', value: `[${wait.join(', ')}]`, tone: 'good' },
        ],
      },
    });

    return { steps, output: wait };
  },
};
