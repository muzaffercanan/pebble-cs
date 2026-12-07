import type { AnimationStep, ProblemDefinition, TileState } from '../../engine/types';

export interface GasStationInput {
  gas: number[];
  cost: number[];
}

export type GasStationOutput = number;

export const gasStationCircuit: ProblemDefinition<GasStationInput, GasStationOutput> = {
  slug: 'gas-station-circuit',
  title: 'Circular Gas Station Tour',
  hook: 'Whenever your tank drops below zero, skip every station behind you and restart ahead.',
  course: 'greedy',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Each station has a net fuel change of gas minus cost. If you start at station S and run dry arriving at station i, then starting at any station between S and i would leave you with even less fuel at i because you arrived at those middle stops with a non-negative tank. So one linear pass finds the only viable start—provided total fuel across the whole loop is non-negative.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'total = 0; tank = 0; start = 0',
    'for i = 0 to gas.length - 1:',
    '  net = gas[i] - cost[i]',
    '  total += net; tank += net',
    '  if tank < 0:',
    '    start = i + 1; tank = 0',
    'return total >= 0 ? start : -1',
  ],
  presets: [
    {
      id: 'classic-loop',
      label: 'Classic loop (start 3)',
      input: { gas: [1, 2, 3, 4, 5], cost: [3, 4, 5, 1, 2] },
    },
    {
      id: 'dry-tank',
      label: 'Impossible (-1)',
      input: { gas: [2, 3, 4], cost: [3, 4, 3] },
    },
    {
      id: 'late-rescue',
      label: 'Late rescue (start 4)',
      input: { gas: [5, 1, 2, 3, 4], cost: [4, 4, 1, 5, 1] },
    },
  ],
  generate(input) {
    const { gas, cost } = input;
    const n = gas.length;
    const nets = gas.map((g, idx) => g - cost[idx]);
    const labels = nets.map((v) => (v >= 0 ? `+${v}` : String(v)));
    const steps: AnimationStep[] = [];

    let total = 0;
    let tank = 0;
    let start = 0;

    const buildStates = (
      current: number | null,
      candidateStart: number,
      mode: 'drive' | 'bust' | 'done-ok' | 'done-fail',
    ): TileState[] =>
      nets.map((_, idx) => {
        if (mode === 'done-fail') return 'rejected';
        if (mode === 'done-ok') return idx === candidateStart ? 'found' : 'compare';
        if (mode === 'bust') {
          if (idx <= (current ?? -1)) return 'rejected';
          return 'idle';
        }
        if (idx < candidateStart) return 'rejected';
        if (idx === current) return 'active';
        if (idx >= candidateStart && current !== null && idx < current) return 'compare';
        return 'idle';
      });

    steps.push({
      title: 'Compute net fuel at each station',
      caption: `Each tile shows gas[i] - cost[i]. Start testing from station 0 with tank = 0 and total = 0.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: labels,
        states: buildStates(null, 0, 'drive'),
        pointers: [{ index: 0, label: 'start', tone: 'mint' }],
        aux: [
          { label: 'Start', value: '0' },
          { label: 'Tank', value: '0' },
          { label: 'Total Net', value: '0' },
        ],
      },
    });

    for (let i = 0; i < n; i += 1) {
      const net = nets[i];
      total += net;
      tank += net;

      if (tank < 0) {
        const failedTank = tank;
        start = i + 1;
        tank = 0;

        steps.push({
          title: `Tank runs dry at station ${i}`,
          caption: `Station ${i} (${gas[i]} - ${cost[i]} = ${labels[i]}) drops tank to ${failedTank}. Discard stations 0..${i} and reset start to ${start}.`,
          codeLine: 6,
          scene: {
            kind: 'array',
            values: labels,
            states: buildStates(i, start, 'bust'),
            pointers:
              start < n
                ? [
                    { index: i, label: 'dry', tone: 'peach' },
                    { index: start, label: 'start', tone: 'mint' },
                  ]
                : [{ index: i, label: 'dry', tone: 'peach' }],
            aux: [
              { label: 'Gas / Cost', value: `${gas[i]} / ${cost[i]}` },
              { label: 'Tank', value: `${failedTank} -> 0`, tone: 'highlight' },
              { label: 'Total Net', value: String(total) },
            ],
          },
        });
      } else {
        steps.push({
          title: `Pass station ${i} (tank = ${tank})`,
          caption: `Station ${i} adds ${gas[i]} gas and spends ${cost[i]} (${labels[i]}). Tank stays non-negative at ${tank}, keeping start = ${start}.`,
          codeLine: 4,
          scene: {
            kind: 'array',
            values: labels,
            states: buildStates(i, start, 'drive'),
            pointers: [
              { index: start, label: 'start', tone: 'mint' },
              { index: i, label: 'i', tone: 'sky' },
            ],
            aux: [
              { label: 'Gas / Cost', value: `${gas[i]} / ${cost[i]}` },
              { label: 'Tank', value: String(tank), tone: 'good' },
              { label: 'Total Net', value: String(total) },
            ],
          },
        });
      }
    }

    const answer = total >= 0 ? start : -1;

    steps.push({
      title: answer >= 0 ? `Start at station ${answer}` : 'No valid tour exists',
      caption:
        answer >= 0
          ? `Total net fuel is ${total} >= 0, so the surviving candidate station ${answer} can complete the full circuit.`
          : `Total net fuel across all stations is ${total} < 0. Not enough gas exists to complete the loop from any station.`,
      codeLine: 7,
      scene: {
        kind: 'array',
        values: labels,
        states: buildStates(null, start, answer >= 0 ? 'done-ok' : 'done-fail'),
        pointers: answer >= 0 ? [{ index: answer, label: 'start', tone: 'mint' }] : undefined,
        aux: [
          { label: 'Total Net', value: String(total), tone: answer >= 0 ? 'good' : 'highlight' },
          { label: 'Result', value: String(answer), tone: answer >= 0 ? 'good' : 'highlight' },
        ],
      },
    });

    return { steps, output: answer };
  },
};
