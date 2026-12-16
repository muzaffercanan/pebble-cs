import type { AnimationStep, ArrayPointer, AuxItem, ProblemDefinition, TileState } from '../../engine/types';

export interface KnapsackItem {
  id: string;
  value: number;
  weight: number;
}

export interface FractionalKnapsackInput {
  items: KnapsackItem[];
  capacity: number;
}

export interface KnapsackPick {
  id: string;
  weightTaken: number;
  valueGained: number;
}

export interface FractionalKnapsackOutput {
  maxValue: number;
  picks: KnapsackPick[];
}

const PSEUDOCODE = [
  'compute ratio[i] = value[i] / weight[i] for each item',
  'sort items descending by value-per-kg ratio',
  'rem = capacity; total = 0',
  'for item in sortedItems:',
  '  if rem == 0: skip item',
  '  else if item.weight <= rem: take 100%; rem -= item.weight',
  '  else: slice fraction rem / item.weight; rem = 0',
];

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function fmtRatio(item: KnapsackItem): string {
  return `${round2(item.value / item.weight)}/kg`;
}

function fmtFraction(num: number, den: number): string {
  const g = gcd(num, den);
  return `${num / g}/${den / g}`;
}

export const fractionKnapsackGreedy: ProblemDefinition<FractionalKnapsackInput, FractionalKnapsackOutput> = {
  slug: 'fraction-knapsack-greedy',
  title: 'Fractional Knapsack Value Ratio',
  hook: 'Pack the highest value-per-kilogram items first, then slice the last item cleanly to fill every remaining gram.',
  course: 'greedy',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Because you can saw or pour any item into fractions, every kilogram inside your pack should earn the steepest rate available. Sorting by value divided by weight puts the richest gold dust ahead of bulky rocks. If swapping one kilogram of a cheaper item for one kilogram of a richer item always raises your haul, greedy packing by ratio is guaranteed optimal.',
  timeComplexity: 'O(n log n)',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'classic-gems',
      label: 'Classic Cut (cap 50kg)',
      input: {
        capacity: 50,
        items: [
          { id: 'C', value: 120, weight: 30 },
          { id: 'A', value: 60, weight: 10 },
          { id: 'B', value: 100, weight: 20 },
        ],
      },
    },
    {
      id: 'total-value-trap',
      label: 'Total-Value Trap (cap 10kg)',
      input: {
        capacity: 10,
        items: [
          { id: 'A', value: 32, weight: 8 },
          { id: 'B', value: 21, weight: 3 },
          { id: 'C', value: 24, weight: 4 },
          { id: 'D', value: 25, weight: 5 },
        ],
      },
    },
    {
      id: 'exact-fit',
      label: 'Exact Whole Fit (cap 12kg)',
      input: {
        capacity: 12,
        items: [
          { id: 'A', value: 15, weight: 5 },
          { id: 'B', value: 20, weight: 4 },
          { id: 'C', value: 24, weight: 6 },
          { id: 'D', value: 12, weight: 2 },
        ],
      },
    },
  ],
  generate(input) {
    const steps: AnimationStep[] = [];
    const { items, capacity } = input;
    const rawValues = items.map((it) => `${it.value}/${it.weight}`);

    steps.push({
      title: 'Measure Value-per-Kg Ratios',
      caption: `Compute value / weight for all ${items.length} items (shown as value/weight on each crate). Do not pick by raw dollar value alone.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: rawValues,
        states: items.map(() => 'idle'),
        pointers: items.map((it, idx) => ({
          index: idx,
          label: `${it.id}:${fmtRatio(it)}`,
          tone: 'sky',
        })),
        aux: [
          { label: 'Capacity', value: `${capacity} kg` },
          { label: 'Total Value', value: '$0' },
        ],
      },
    });

    const sorted = [...items].sort((a, b) => b.value / b.weight - a.value / a.weight);
    const sortedValues = sorted.map((it) => `${it.value}/${it.weight}`);

    steps.push({
      title: 'Sort Descending by Ratio',
      caption: `Order items from richest rate to lowest (${sorted.map((it) => `${it.id}:${fmtRatio(it)}`).join(' > ')}) so every kilogram added earns the top possible return.`,
      codeLine: 2,
      scene: {
        kind: 'array',
        values: sortedValues,
        states: sorted.map(() => 'compare'),
        pointers: sorted.map((it, idx) => ({
          index: idx,
          label: `${it.id}:${fmtRatio(it)}`,
          tone: 'lemon',
        })),
        aux: [
          { label: 'Remaining', value: `${capacity} / ${capacity} kg` },
          { label: 'Total Value', value: '$0' },
        ],
      },
    });

    let remaining = capacity;
    let totalValue = 0;
    const picks: KnapsackPick[] = [];
    const statusList: ('idle' | 'full' | 'partial' | 'skip')[] = sorted.map(() => 'idle');
    const pinLabels: string[] = sorted.map((it) => `${it.id}:${fmtRatio(it)}`);

    const buildPackingScene = (focusIdx: number | null, aux: AuxItem[]) => {
      const states: TileState[] = statusList.map((st, idx) => {
        if (st === 'full') return 'found';
        if (st === 'partial') return 'active';
        if (st === 'skip') return 'rejected';
        return idx === focusIdx ? 'compare' : 'idle';
      });
      const pointers: ArrayPointer[] = sorted.map((_, idx) => {
        const st = statusList[idx];
        const tone: ArrayPointer['tone'] =
          st === 'full' ? 'mint' : st === 'partial' || st === 'skip' ? 'peach' : 'sky';
        return { index: idx, label: pinLabels[idx], tone };
      });
      return {
        kind: 'array' as const,
        values: sortedValues,
        states,
        pointers,
        aux,
      };
    };

    for (let i = 0; i < sorted.length; i++) {
      const item = sorted[i];

      if (remaining === 0) {
        statusList[i] = 'skip';
        pinLabels[i] = `${item.id}:0%`;
        steps.push({
          title: `Skip ${item.id} (Sack Full)`,
          caption: `Remaining capacity is already 0 kg, so leave ${item.id} (${item.weight} kg at ${fmtRatio(item)}) behind.`,
          codeLine: 5,
          scene: buildPackingScene(i, [
            { label: 'Remaining', value: `0 / ${capacity} kg` },
            { label: 'Total Value', value: `$${round2(totalValue)}`, tone: 'good' },
            { label: 'Action', value: `Skip ${item.id}` },
          ]),
        });
        continue;
      }

      if (item.weight <= remaining) {
        remaining -= item.weight;
        totalValue += item.value;
        picks.push({ id: item.id, weightTaken: item.weight, valueGained: item.value });
        statusList[i] = 'full';
        pinLabels[i] = `${item.id}:100%`;

        steps.push({
          title: `Pack All of ${item.id} (+$${item.value})`,
          caption: `${item.id} weighs ${item.weight} kg, which fits inside ${remaining + item.weight} kg remaining. Take 100% for +$${item.value} (${remaining} kg left).`,
          codeLine: 6,
          scene: buildPackingScene(i, [
            { label: 'Remaining', value: `${remaining} / ${capacity} kg`, tone: remaining === 0 ? 'highlight' : 'default' },
            { label: 'Total Value', value: `$${round2(totalValue)}`, tone: 'good' },
            { label: 'Action', value: `Take 100% ${item.id}`, tone: 'good' },
          ]),
        });
      } else {
        const takeWeight = remaining;
        const fracStr = fmtFraction(takeWeight, item.weight);
        const gained = round2((item.value * takeWeight) / item.weight);
        totalValue = round2(totalValue + gained);
        remaining = 0;
        picks.push({ id: item.id, weightTaken: takeWeight, valueGained: gained });
        statusList[i] = 'partial';
        pinLabels[i] = `${item.id}:${fracStr}`;

        steps.push({
          title: `Slice ${fracStr} of ${item.id} (+$${gained})`,
          caption: `Only ${takeWeight} kg remains while ${item.id} weighs ${item.weight} kg. Take ${fracStr} of ${item.id} at ${fmtRatio(item)} to earn +$${gained} and fill the sack.`,
          codeLine: 7,
          scene: buildPackingScene(i, [
            { label: 'Remaining', value: `0 / ${capacity} kg`, tone: 'highlight' },
            { label: 'Total Value', value: `$${round2(totalValue)}`, tone: 'good' },
            { label: 'Action', value: `Slice ${fracStr} ${item.id}`, tone: 'highlight' },
          ]),
        });
      }
    }

    const summary = picks.map((p, idx) => `${p.id}(${pinLabels[idx].split(':')[1]})`).join(', ');
    steps.push({
      title: `Optimal Haul: $${round2(totalValue)}`,
      caption: `Packed ${capacity - remaining} of ${capacity} kg for maximum value $${round2(totalValue)}. No exchange can improve this because slots were filled in strict ratio order.`,
      codeLine: 4,
      scene: buildPackingScene(null, [
        { label: 'Max Value', value: `$${round2(totalValue)}`, tone: 'good' },
        { label: 'Sack Used', value: `${capacity - remaining}/${capacity} kg`, tone: 'good' },
        { label: 'Picked', value: summary },
      ]),
    });

    return {
      steps,
      output: {
        maxValue: round2(totalValue),
        picks,
      },
    };
  },
};
