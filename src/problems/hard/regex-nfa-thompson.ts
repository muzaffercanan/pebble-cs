import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphNodeState,
  GraphScene,
  ProblemDefinition,
} from '../../engine/types';

export interface NfaNodeSpec {
  id: string;
  x: number;
  y: number;
}

export interface NfaTransition {
  from: string;
  to: string;
  symbol: string;
}

export interface RegexNfaInput {
  regex: string;
  text: string;
  startId: string;
  acceptId: string;
  nodes: NfaNodeSpec[];
  transitions: NfaTransition[];
}

export interface RegexNfaOutput {
  accepted: boolean;
  finalStates: string[];
  history: string[][];
}

const PSEUDOCODE = [
  'S = epsilonClosure({start})',
  'for ch in text:',
  '  M = {v | u in S and (u --ch--> v)}',
  '  if M is empty: return REJECT',
  '  S = epsilonClosure(M)',
  'return (accept in S) ? ACCEPT : REJECT',
];

function computeEpsClosure(
  seeds: Set<string>,
  transitions: NfaTransition[],
): { closure: Set<string>; epsEdges: Set<string>; added: Set<string> } {
  const closure = new Set<string>(seeds);
  const epsEdges = new Set<string>();
  const added = new Set<string>();
  const queue = [...seeds];
  while (queue.length > 0) {
    const u = queue.shift()!;
    for (const tr of transitions) {
      if (tr.from === u && tr.symbol === 'ε') {
        epsEdges.add(`${tr.from}->${tr.to}`);
        if (!closure.has(tr.to)) {
          closure.add(tr.to);
          added.add(tr.to);
          queue.push(tr.to);
        }
      }
    }
  }
  return { closure, epsEdges, added };
}

function fmtSet(ids: string[]): string {
  return ids.length === 0 ? '∅' : `{${ids.join(', ')}}`;
}

function fmtTape(text: string, cursor: number): string {
  if (text.length === 0) return 'ε';
  if (cursor >= text.length) return `${text} ✓`;
  return text
    .split('')
    .map((ch, idx) => (idx === cursor ? `[${ch}]` : ch))
    .join('');
}

export const regexNfaThompson: ProblemDefinition<RegexNfaInput, RegexNfaOutput> = {
  slug: 'regex-nfa-thompson',
  title: 'NFA Epsilon-Closure Walk',
  hook: 'Track a whole set of active states across free ε-jumps and character edges so Thompson NFAs never need to guess a single branch.',
  course: 'theory',
  difficulty: 'hard',
  stageKind: 'graph',
  intuition:
    'Thompson construction turns a regex into a tiny graph with free ε-arrows that split or loop without reading any input character. Instead of backtracking down one failed branch after another, keep every reachable state alive in one active set S. Each input symbol nudges S across matching character arrows, then ε-closure floods outward along every free ε-arrow until the next character arrives.',
  timeComplexity: 'O(|V| · |text|)',
  spaceComplexity: 'O(|V|)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'alt-star-accept',
      label: '(a|b)*a on "ba" (Accept)',
      input: {
        regex: '(a|b)*a',
        text: 'ba',
        startId: 'q0',
        acceptId: 'q8',
        nodes: [
          { id: 'q0', x: 50, y: 54 }, { id: 'q1', x: 122, y: 168 },
          { id: 'q2', x: 204, y: 116 }, { id: 'q3', x: 288, y: 116 },
          { id: 'q4', x: 204, y: 232 }, { id: 'q5', x: 288, y: 232 },
          { id: 'q6', x: 370, y: 168 }, { id: 'q7', x: 442, y: 54 }, { id: 'q8', x: 514, y: 142 },
        ],
        transitions: [
          { from: 'q0', to: 'q1', symbol: 'ε' }, { from: 'q0', to: 'q7', symbol: 'ε' },
          { from: 'q1', to: 'q2', symbol: 'ε' }, { from: 'q1', to: 'q4', symbol: 'ε' },
          { from: 'q2', to: 'q3', symbol: 'a' }, { from: 'q4', to: 'q5', symbol: 'b' },
          { from: 'q3', to: 'q6', symbol: 'ε' }, { from: 'q5', to: 'q6', symbol: 'ε' },
          { from: 'q6', to: 'q1', symbol: 'ε' }, { from: 'q6', to: 'q7', symbol: 'ε' },
          { from: 'q7', to: 'q8', symbol: 'a' },
        ],
      },
    },
    {
      id: 'kleene-bypass',
      label: 'ab*a on "aa" (ε-Bypass)',
      input: {
        regex: 'ab*a',
        text: 'aa',
        startId: 'q0',
        acceptId: 'q5',
        nodes: [
          { id: 'q0', x: 55, y: 145 }, { id: 'q1', x: 150, y: 145 },
          { id: 'q2', x: 240, y: 220 }, { id: 'q3', x: 330, y: 220 },
          { id: 'q4', x: 405, y: 145 }, { id: 'q5', x: 500, y: 145 },
        ],
        transitions: [
          { from: 'q0', to: 'q1', symbol: 'a' },
          { from: 'q1', to: 'q2', symbol: 'ε' }, { from: 'q1', to: 'q4', symbol: 'ε' },
          { from: 'q2', to: 'q3', symbol: 'b' },
          { from: 'q3', to: 'q2', symbol: 'ε' }, { from: 'q3', to: 'q4', symbol: 'ε' },
          { from: 'q4', to: 'q5', symbol: 'a' },
        ],
      },
    },
    {
      id: 'alt-dead-end',
      label: '(ab|ba) on "aa" (Reject)',
      input: {
        regex: '(ab|ba)',
        text: 'aa',
        startId: 'q0',
        acceptId: 'q7',
        nodes: [
          { id: 'q0', x: 55, y: 145 },
          { id: 'q1', x: 165, y: 82 }, { id: 'q2', x: 285, y: 82 }, { id: 'q3', x: 405, y: 82 },
          { id: 'q4', x: 165, y: 212 }, { id: 'q5', x: 285, y: 212 }, { id: 'q6', x: 405, y: 212 },
          { id: 'q7', x: 505, y: 145 },
        ],
        transitions: [
          { from: 'q0', to: 'q1', symbol: 'ε' }, { from: 'q0', to: 'q4', symbol: 'ε' },
          { from: 'q1', to: 'q2', symbol: 'a' }, { from: 'q2', to: 'q3', symbol: 'b' },
          { from: 'q3', to: 'q7', symbol: 'ε' },
          { from: 'q4', to: 'q5', symbol: 'b' }, { from: 'q5', to: 'q6', symbol: 'a' },
          { from: 'q6', to: 'q7', symbol: 'ε' },
        ],
      },
    },
  ],
  generate(input) {
    const { regex, text, startId, acceptId, nodes, transitions } = input;
    const nodeOrder = nodes.map((n) => n.id);
    const sortIds = (set: Set<string>) => nodeOrder.filter((id) => set.has(id));
    const roleOf = new Map<string, string>();
    for (const n of nodes) {
      if (n.id === acceptId) {
        roleOf.set(n.id, 'ACCEPT');
      } else {
        const out = transitions.filter((tr) => tr.from === n.id);
        const sym = out.find((tr) => tr.symbol !== 'ε')?.symbol;
        const base = sym ? `on ${sym}` : 'ε';
        roleOf.set(n.id, n.id === startId ? `start·${base}` : base);
      }
    }

    const steps: AnimationStep[] = [];
    const buildScene = (opts: {
      current?: Set<string>;
      frontier?: Set<string>;
      settled?: Set<string>;
      path?: Set<string>;
      edgeStates?: Map<string, GraphEdgeState>;
      activeTray: string[];
      cursor: number;
      extraAux?: AuxItem[];
    }): GraphScene => ({
      kind: 'graph',
      nodes: nodes.map((n) => {
        let state: GraphNodeState = 'unvisited';
        if (opts.path?.has(n.id)) state = 'path';
        else if (opts.current?.has(n.id)) state = 'current';
        else if (opts.frontier?.has(n.id)) state = 'frontier';
        else if (opts.settled?.has(n.id)) state = 'settled';
        return { id: n.id, label: n.id, x: n.x, y: n.y, badge: roleOf.get(n.id), state };
      }),
      edges: transitions.map((tr) => ({
        from: tr.from,
        to: tr.to,
        directed: true,
        state: opts.edgeStates?.get(`${tr.from}->${tr.to}`) ?? 'idle',
      })),
      trayTitle: 'Active NFA Set',
      trayItems: opts.activeTray.map((id) => ({
        label: id,
        detail: roleOf.get(id),
        top: id === acceptId || opts.frontier?.has(id),
      })),
      aux: [
        { label: 'Regex', value: regex },
        { label: 'Tape', value: fmtTape(text, opts.cursor) },
        { label: 'Active Set', value: fmtSet(opts.activeTray) },
        ...(opts.extraAux ?? []),
      ],
    });

    const init = computeEpsClosure(new Set([startId]), transitions);
    let activeSet = init.closure;
    const history: string[][] = [sortIds(activeSet)];

    steps.push({
      title: `Seed start state ${startId}`,
      caption: `Begin Thompson NFA simulation for "${regex}" at ${startId} before scanning "${text}".`,
      codeLine: 1,
      scene: buildScene({
        current: new Set([startId]),
        activeTray: [startId],
        cursor: 0,
      }),
    });

    if (init.epsEdges.size > 0) {
      const edgeStates = new Map<string, GraphEdgeState>();
      for (const e of init.epsEdges) edgeStates.set(e, 'relaxed');
      steps.push({
        title: `Initial ε-closure → ${fmtSet(history[0])}`,
        caption: `Follow free ε-arrows from ${startId} without reading input, activating ${fmtSet(history[0])} simultaneously.`,
        codeLine: 1,
        scene: buildScene({
          current: new Set([startId]),
          frontier: init.added,
          edgeStates,
          activeTray: history[0],
          cursor: 0,
          extraAux: [{ label: 'Action', value: 'ε-closure', tone: 'highlight' }],
        }),
      });
    }

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const moved = new Set<string>();
      const moveEdges = new Map<string, GraphEdgeState>();
      for (const tr of transitions) {
        if (activeSet.has(tr.from) && tr.symbol === ch) {
          moved.add(tr.to);
          moveEdges.set(`${tr.from}->${tr.to}`, 'checking');
        }
      }

      if (moved.size === 0) {
        activeSet = new Set();
        history.push([]);
        steps.push({
          title: `Read '${ch}' → ∅ (Dead End)`,
          caption: `No state in ${fmtSet(history[history.length - 2])} has an outgoing '${ch}' transition. Active set empties to ∅ — REJECT.`,
          codeLine: 4,
          scene: buildScene({
            activeTray: [],
            cursor: i,
            extraAux: [{ label: 'Verdict', value: 'REJECT (∅)', tone: 'highlight' }],
          }),
        });
        return { steps, output: { accepted: false, finalStates: [], history } };
      }

      const movedList = sortIds(moved);
      steps.push({
        title: `Read '${ch}': move to ${fmtSet(movedList)}`,
        caption: `Consume '${ch}' from active set ${fmtSet(sortIds(activeSet))}; states with 'on ${ch}' step forward to ${fmtSet(movedList)} while unmatched branches drop.`,
        codeLine: 3,
        scene: buildScene({
          current: activeSet,
          frontier: moved,
          edgeStates: moveEdges,
          activeTray: movedList,
          cursor: i,
          extraAux: [{ label: 'Move', value: `on '${ch}'`, tone: 'highlight' }],
        }),
      });

      const next = computeEpsClosure(moved, transitions);
      activeSet = next.closure;
      const closedList = sortIds(activeSet);
      history.push(closedList);

      const epsStates = new Map<string, GraphEdgeState>();
      for (const e of next.epsEdges) epsStates.set(e, 'relaxed');

      steps.push({
        title: next.epsEdges.size > 0 ? `ε-closure → ${fmtSet(closedList)}` : `Settle ${fmtSet(closedList)}`,
        caption:
          next.epsEdges.size > 0
            ? `Flood along ε-arrows from ${fmtSet(movedList)} to expand the active set to ${fmtSet(closedList)}.`
            : `No ε-arrows leave ${fmtSet(movedList)}, so the active set settles at ${fmtSet(closedList)}.`,
        codeLine: 5,
        scene: buildScene({
          settled: next.added.size > 0 ? moved : activeSet,
          frontier: next.added,
          edgeStates: epsStates,
          activeTray: closedList,
          cursor: i + 1,
          extraAux: [{ label: 'Action', value: next.epsEdges.size > 0 ? 'ε-closure' : 'settled' }],
        }),
      });
    }

    const finalStates = sortIds(activeSet);
    const accepted = activeSet.has(acceptId);
    steps.push({
      title: accepted ? `Accepted at ${acceptId}` : `Rejected (missing ${acceptId})`,
      caption: accepted
        ? `Input "${text}" finished with accept state ${acceptId} inside ${fmtSet(finalStates)} — ACCEPT.`
        : `Input "${text}" finished in ${fmtSet(finalStates)}, which misses accept state ${acceptId} — REJECT.`,
      codeLine: 6,
      scene: buildScene({
        path: accepted ? new Set([acceptId]) : undefined,
        settled: activeSet,
        activeTray: finalStates,
        cursor: text.length,
        extraAux: [{ label: 'Verdict', value: accepted ? 'ACCEPT' : 'REJECT', tone: accepted ? 'good' : 'highlight' }],
      }),
    });

    return { steps, output: { accepted, finalStates, history } };
  },
};
