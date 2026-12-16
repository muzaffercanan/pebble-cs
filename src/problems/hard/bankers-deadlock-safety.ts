import type {
  AnimationStep,
  AuxItem,
  GridCellState,
  ProblemDefinition,
} from '../../engine/types';

export interface BankerProcess {
  id: string;
  alloc: number[];
  max: number[];
}

export interface BankerInput {
  resources: string[];
  available: number[];
  processes: BankerProcess[];
}

export interface BankerOutput {
  safe: boolean;
  sequence: string[];
}

function fmtVec(vec: number[]): string {
  return vec.join(' ');
}

function fits(need: number[], work: number[]): boolean {
  return need.every((val, idx) => val <= work[idx]);
}

function buildScene(
  input: BankerInput,
  needs: number[][],
  work: number[],
  finished: boolean[],
  order: Map<number, number>,
  activeIdx: number | null,
  activeState: GridCellState,
  sequence: string[],
  deadlocked: boolean,
  verdict?: 'SAFE' | 'UNSAFE',
) {
  const colLabels = ['Alloc', 'Max', 'Need', 'Status'];
  const rowLabels = input.processes.map((p) => p.id);

  const cells = input.processes.map((proc, i) => {
    let rowState: GridCellState = 'idle';
    let statusText = 'Wait';

    if (finished[i]) {
      rowState = 'done';
      statusText = `Done #${order.get(i)}`;
    } else if (deadlocked) {
      rowState = 'blocked';
      statusText = 'Stuck';
    } else if (i === activeIdx) {
      rowState = activeState;
      statusText = activeState === 'blocked' ? 'Need > Work' : 'Grant';
    }

    return [
      { value: fmtVec(proc.alloc), state: rowState },
      { value: fmtVec(proc.max), state: rowState },
      { value: fmtVec(needs[i]), state: rowState },
      { value: statusText, state: rowState },
    ];
  });

  const aux: AuxItem[] = [
    { label: `Work (${input.resources.join(',')})`, value: `[${work.join(', ')}]`, tone: 'highlight' },
    {
      label: 'Safe Seq',
      value: sequence.length > 0 ? sequence.join(' -> ') : '—',
      tone: sequence.length === input.processes.length ? 'good' : 'default',
    },
    { label: 'Finished', value: `${sequence.length}/${input.processes.length}` },
    ...(verdict
      ? [{ label: 'Verdict', value: verdict, tone: (verdict === 'SAFE' ? 'good' : 'highlight') as AuxItem['tone'] }]
      : []),
  ];

  return { kind: 'grid' as const, rowLabels, colLabels, cells, aux };
}

export const bankersDeadlockSafety: ProblemDefinition<BankerInput, BankerOutput> = {
  slug: 'bankers-deadlock-safety',
  title: "Banker's Deadlock Safety Check",
  hook: 'Simulate finishing processes one by one to prove the system can avoid deadlock.',
  course: 'operating-systems',
  difficulty: 'hard',
  stageKind: 'grid',
  intuition:
    'Think of a small-town banker lending cash from a shared vault to borrowers who promised a maximum credit line. If any borrower can finish with the cash currently in the vault, let them finish and return everything they borrowed. Repeating this until everyone clears proves a safe schedule exists; getting stuck means deadlock is possible.',
  timeComplexity: 'O(P² · R)',
  spaceComplexity: 'O(P · R)',
  pseudocode: [
    'need[i] = max[i] - alloc[i] for each process',
    'work = available.copy(), finish = [false..]',
    'repeat:',
    '  find i where !finish[i] and need[i] <= work',
    '  if none found: break',
    '  work += alloc[i]; finish[i] = true; seq.push(i)',
    'return all(finish) ? SAFE(seq) : UNSAFE',
  ],
  presets: [
    {
      id: 'safe-classic',
      label: 'Classic Safe State (4 procs)',
      input: {
        resources: ['A', 'B', 'C'],
        available: [3, 3, 2],
        processes: [
          { id: 'P0', alloc: [0, 1, 0], max: [7, 5, 3] },
          { id: 'P1', alloc: [2, 0, 0], max: [3, 2, 2] },
          { id: 'P2', alloc: [3, 0, 2], max: [9, 0, 2] },
          { id: 'P3', alloc: [2, 1, 1], max: [2, 2, 2] },
        ],
      },
    },
    {
      id: 'unsafe-deadlock',
      label: 'Unsafe Partial Progress (3 procs)',
      input: {
        resources: ['A', 'B', 'C'],
        available: [1, 0, 1],
        processes: [
          { id: 'P0', alloc: [2, 1, 0], max: [5, 2, 2] },
          { id: 'P1', alloc: [1, 2, 1], max: [2, 2, 2] },
          { id: 'P2', alloc: [1, 1, 2], max: [4, 3, 4] },
        ],
      },
    },
    {
      id: 'tight-chain',
      label: 'Exact-Fit Chain (3 procs)',
      input: {
        resources: ['R0', 'R1'],
        available: [1, 1],
        processes: [
          { id: 'P0', alloc: [2, 0], max: [4, 2] },
          { id: 'P1', alloc: [1, 1], max: [2, 2] },
          { id: 'P2', alloc: [0, 2], max: [4, 4] },
        ],
      },
    },
  ],
  generate(input) {
    const steps: AnimationStep[] = [];
    const n = input.processes.length;
    const needs = input.processes.map((p) => p.max.map((m, r) => m - p.alloc[r]));
    const work = [...input.available];
    const finished = new Array<boolean>(n).fill(false);
    const order = new Map<number, number>();
    const sequence: string[] = [];

    steps.push({
      title: 'Compute Need Matrix',
      caption: `Subtract Alloc from Max for each process and initialize Work to [${work.join(', ')}].`,
      codeLine: 1,
      scene: buildScene(input, needs, work, finished, order, null, 'idle', sequence, false),
    });

    while (sequence.length < n) {
      let progressed = false;

      for (let i = 0; i < n; i++) {
        if (finished[i]) continue;
        const proc = input.processes[i];

        if (fits(needs[i], work)) {
          steps.push({
            title: `${proc.id} Can Finish`,
            caption: `${proc.id} needs [${needs[i].join(', ')}] <= Work [${work.join(', ')}], so it can run to completion.`,
            codeLine: 4,
            scene: buildScene(input, needs, work, finished, order, i, 'active', sequence, false),
          });

          for (let r = 0; r < work.length; r++) {
            work[r] += proc.alloc[r];
          }
          finished[i] = true;
          sequence.push(proc.id);
          order.set(i, sequence.length);
          progressed = true;

          steps.push({
            title: `Release ${proc.id} Resources`,
            caption: `${proc.id} returns Alloc [${proc.alloc.join(', ')}], raising Work to [${work.join(', ')}].`,
            codeLine: 6,
            scene: buildScene(input, needs, work, finished, order, i, 'done', sequence, false),
          });
        } else {
          steps.push({
            title: `Skip ${proc.id}`,
            caption: `${proc.id} needs [${needs[i].join(', ')}], which exceeds current Work [${work.join(', ')}].`,
            codeLine: 4,
            scene: buildScene(input, needs, work, finished, order, i, 'blocked', sequence, false),
          });
        }
      }

      if (!progressed) {
        steps.push({
          title: 'No Process Can Proceed',
          caption: 'A full scan found no waiting process whose Need fits inside Work; stopping search.',
          codeLine: 5,
          scene: buildScene(input, needs, work, finished, order, null, 'idle', sequence, true),
        });
        break;
      }
    }

    const safe = sequence.length === n;
    steps.push({
      title: safe ? 'System Is Safe' : 'System Is Unsafe',
      caption: safe
        ? `All processes finished in safe order: ${sequence.join(' -> ')}.`
        : `Only ${sequence.length} of ${n} processes could finish; remaining processes risk deadlock.`,
      codeLine: 7,
      scene: buildScene(input, needs, work, finished, order, null, 'idle', sequence, !safe, safe ? 'SAFE' : 'UNSAFE'),
    });

    return { steps, output: { safe, sequence } };
  },
};
