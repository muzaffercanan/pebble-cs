import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphEdgeView,
  GraphNodeState,
  GraphNodeView,
  ProblemDefinition,
} from '../../engine/types';

export interface DfaInput {
  inputString: string;
}

export interface DfaOutput {
  accepted: boolean;
  finalState: string;
  trace: string[];
}

interface StateSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  accept?: boolean;
}

const STATES: StateSpec[] = [
  { id: 'q0', label: 'q0', x: 115, y: 145 },
  { id: 'q1', label: 'q1', x: 280, y: 145 },
  { id: 'q2', label: 'q2', x: 445, y: 145, accept: true },
];

const TRANSITIONS: Record<string, Record<'0' | '1', string>> = {
  q0: { '0': 'q1', '1': 'q0' },
  q1: { '0': 'q1', '1': 'q2' },
  q2: { '0': 'q1', '1': 'q0' },
};

const DISPLAY_EDGES: { from: string; to: string; symbol: '0' | '1' }[] = [
  { from: 'q0', to: 'q1', symbol: '0' },
  { from: 'q0', to: 'q0', symbol: '1' },
  { from: 'q1', to: 'q1', symbol: '0' },
  { from: 'q1', to: 'q2', symbol: '1' },
  { from: 'q2', to: 'q1', symbol: '0' },
  { from: 'q2', to: 'q0', symbol: '1' },
];

export const dfaStringMatcher: ProblemDefinition<DfaInput, DfaOutput> = {
  slug: 'dfa-string-matcher',
  title: 'DFA State Machine Walk',
  hook: 'Check if a binary string ends with "01" by following one deterministic arrow per symbol.',
  course: 'theory',
  difficulty: 'easy',
  stageKind: 'graph',
  intuition:
    'A deterministic finite automaton remembers only the tiny piece of history that still matters. Here q0 means no useful suffix yet, q1 means the last symbol was 0, and q2 means the last two symbols were 01. Each incoming bit pushes a single token along exactly one arrow, and the string is accepted if the token lands on q2 when the tape runs out.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'state = q0',
    'for each symbol ch in inputString:',
    '  state = delta[state][ch]',
    'if state in ACCEPT_STATES:',
    '  return ACCEPT',
    'return REJECT',
  ],
  presets: [
    {
      id: 'accept-1001',
      label: 'Accepts "1001" (ends with 01)',
      input: { inputString: '1001' },
    },
    {
      id: 'reject-0110',
      label: 'Rejects "0110" (leaves q2)',
      input: { inputString: '0110' },
    },
    {
      id: 'empty-input',
      label: 'Empty string "" (edge case)',
      input: { inputString: '' },
    },
  ],
  generate(input) {
    const bits = input.inputString.split('') as ('0' | '1')[];
    let current = 'q0';
    const trace: string[] = [current];
    const visited = new Set<string>([current]);
    const steps: AnimationStep[] = [];

    const buildScene = (
      cursor: number,
      activeEdge: { from: string; to: string; symbol: '0' | '1' } | null,
      finalVerdict: 'accept' | 'reject' | null,
      aux: AuxItem[],
    ) => {
      const nodeViews: GraphNodeView[] = STATES.map((s) => {
        let state: GraphNodeState = 'unvisited';
        if (s.id === current) {
          state = finalVerdict === 'accept' ? 'path' : 'current';
        } else if (visited.has(s.id)) {
          state = 'settled';
        }
        return {
          id: s.id,
          label: s.label,
          x: s.x,
          y: s.y,
          badge: s.accept ? 'accept' : s.id === 'q0' ? 'start' : undefined,
          state,
        };
      });

      const edgeViews: GraphEdgeView[] = DISPLAY_EDGES.map((e) => {
        let state: GraphEdgeState = 'idle';
        if (
          activeEdge &&
          activeEdge.from === e.from &&
          activeEdge.to === e.to &&
          activeEdge.symbol === e.symbol
        ) {
          state = 'checking';
        }
        return {
          from: e.from,
          to: e.to,
          weight: Number(e.symbol),
          directed: true,
          state,
        };
      });

      const trayItems =
        bits.length === 0
          ? [{ label: 'ε', detail: 'empty', top: true }]
          : bits.map((ch, idx) => ({
              label: ch,
              detail: idx < cursor ? 'read' : idx === cursor ? 'next' : 'wait',
              top: idx === cursor,
            }));

      return {
        kind: 'graph' as const,
        nodes: nodeViews,
        edges: edgeViews,
        trayTitle: 'Input Tape',
        trayItems,
        aux,
      };
    };

    steps.push({
      title: 'Initialize at start state q0',
      caption:
        bits.length === 0
          ? 'Place the token on start state q0. The input tape is empty, so no transitions will fire.'
          : `Place the token on start state q0 before reading "${input.inputString}" left to right.`,
      codeLine: 1,
      scene: buildScene(0, null, null, [
        { label: 'State', value: current, tone: 'highlight' },
        { label: 'Rule', value: 'Ends with 01' },
      ]),
    });

    for (let i = 0; i < bits.length; i++) {
      const ch = bits[i];
      const prev = current;
      const next = TRANSITIONS[prev][ch];
      current = next;
      visited.add(current);
      trace.push(current);

      steps.push({
        title: `Read '${ch}': ${prev} → ${next}`,
        caption: `On input bit '${ch}' at index ${i}, follow delta(${prev}, ${ch}) = ${next}.`,
        codeLine: 3,
        scene: buildScene(i + 1, { from: prev, to: next, symbol: ch }, null, [
          { label: 'Read', value: `bit[${i}] = '${ch}'`, tone: 'highlight' },
          { label: 'State', value: current, tone: current === 'q2' ? 'good' : 'highlight' },
          { label: 'Progress', value: `${i + 1} / ${bits.length}` },
        ]),
      });
    }

    const accepted = current === 'q2';
    steps.push({
      title: accepted ? 'String accepted at q2' : `String rejected at ${current}`,
      caption: accepted
        ? `Tape exhausted on accepting state q2, so "${input.inputString}" ends with "01" and is ACCEPTED.`
        : `Tape exhausted on non-accepting state ${current}, so "${input.inputString}" is REJECTED.`,
      codeLine: accepted ? 5 : 6,
      scene: buildScene(bits.length, null, accepted ? 'accept' : 'reject', [
        { label: 'Final State', value: current, tone: accepted ? 'good' : 'default' },
        { label: 'Verdict', value: accepted ? 'ACCEPT' : 'REJECT', tone: accepted ? 'good' : 'highlight' },
      ]),
    });

    return {
      steps,
      output: { accepted, finalState: current, trace },
    };
  },
};
