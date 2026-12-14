import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphEdgeView,
  GraphNodeState,
  GraphNodeView,
  GraphScene,
  ProblemDefinition,
} from '../../engine/types';

export interface FloydNodeSpec {
  id: string;
  x: number;
  y: number;
  next: string | null;
}

export interface FloydInput {
  head: string;
  nodes: FloydNodeSpec[];
}

export interface FloydOutput {
  hasCycle: boolean;
  meetingNode: string | null;
  entryNode: string | null;
  rounds: number;
}

export const cycleDetectFloyd: ProblemDefinition<FloydInput, FloydOutput> = {
  slug: 'cycle-detect-floyd',
  title: 'Tortoise & Hare Cycle Check',
  hook: 'Send a slow walker and a fast runner down a linked chain to catch loops in O(1) extra memory.',
  course: 'graphs-trees',
  difficulty: 'easy',
  stageKind: 'graph',
  intuition:
    'Imagine two joggers on a looping track where one runs twice as fast as the other. If the path ends at a dead end, the fast runner reaches null first. If there is a loop, the fast runner laps the slow walker inside the ring and they land on the exact same stone; resetting one walker to the start and stepping both by one forces them to meet right at the loop entrance.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'slow = head; fast = head',
    'while fast != null and fast.next != null:',
    '  slow = slow.next; fast = fast.next.next',
    '  if slow == fast: break  // cycle found',
    'if fast == null or fast.next == null: return null',
    'slow = head; while slow != fast: slow = slow.next; fast = fast.next',
    'return slow  // cycle entry',
  ],
  presets: [
    {
      id: 'lollipop-loop',
      label: 'Lollipop 6-node cycle',
      input: {
        head: 'N1',
        nodes: [
          { id: 'N1', x: 70, y: 145, next: 'N2' },
          { id: 'N2', x: 175, y: 145, next: 'N3' },
          { id: 'N3', x: 290, y: 145, next: 'N4' },
          { id: 'N4', x: 375, y: 70, next: 'N5' },
          { id: 'N5', x: 485, y: 145, next: 'N6' },
          { id: 'N6', x: 375, y: 220, next: 'N3' },
        ],
      },
    },
    {
      id: 'acyclic-line',
      label: 'Straight 5-node chain (no loop)',
      input: {
        head: 'A',
        nodes: [
          { id: 'A', x: 75, y: 145, next: 'B' },
          { id: 'B', x: 175, y: 145, next: 'C' },
          { id: 'C', x: 275, y: 145, next: 'D' },
          { id: 'D', x: 375, y: 145, next: 'E' },
          { id: 'E', x: 475, y: 145, next: null },
        ],
      },
    },
    {
      id: 'full-ring',
      label: 'Pure 4-node ring',
      input: {
        head: 'P1',
        nodes: [
          { id: 'P1', x: 170, y: 145, next: 'P2' },
          { id: 'P2', x: 280, y: 70, next: 'P3' },
          { id: 'P3', x: 390, y: 145, next: 'P4' },
          { id: 'P4', x: 280, y: 220, next: 'P1' },
        ],
      },
    },
  ],
  generate(input) {
    const nextOf = new Map<string, string | null>();
    for (const n of input.nodes) nextOf.set(n.id, n.next);

    const edges: [string, string][] = input.nodes
      .filter((n): n is FloydNodeSpec & { next: string } => n.next !== null)
      .map((n) => [n.id, n.next]);

    const visited = new Set<string>([input.head]);
    const steps: AnimationStep[] = [];

    const buildScene = (opts: {
      slow: string | null;
      fast: string | null;
      phase: string;
      rounds: number;
      activeEdges?: [string, string][];
      entryNode?: string | null;
      auxTone?: AuxItem['tone'];
    }): GraphScene => {
      const { slow, fast, phase, rounds, activeEdges = [], entryNode, auxTone = 'default' } = opts;
      const activeSet = new Set(activeEdges.map(([u, v]) => `${u}->${v}`));

      const nodeViews: GraphNodeView[] = input.nodes.map((n) => {
        const isSlow = slow === n.id;
        const isFast = fast === n.id;
        let state: GraphNodeState = visited.has(n.id) ? 'settled' : 'unvisited';
        if (entryNode === n.id) state = 'path';
        else if (isSlow && isFast) state = 'path';
        else if (isSlow) state = 'current';
        else if (isFast) state = 'frontier';

        let badge: string | undefined;
        if (entryNode === n.id) badge = 'ENTRY';
        else if (isSlow && isFast) badge = 'T=H';
        else if (isSlow) badge = 'T';
        else if (isFast) badge = 'H';

        return { id: n.id, label: n.id, x: n.x, y: n.y, badge, state };
      });

      const edgeViews: GraphEdgeView[] = edges.map(([from, to]) => {
        const key = `${from}->${to}`;
        let state: GraphEdgeState = 'idle';
        if (entryNode && (from === entryNode || to === entryNode)) state = 'relaxed';
        if (activeSet.has(key)) state = 'checking';
        return { from, to, directed: true, state };
      });

      return {
        kind: 'graph' as const,
        nodes: nodeViews,
        edges: edgeViews,
        trayTitle: 'Runners',
        trayItems: [
          { label: 'Tortoise (T)', detail: slow ?? 'null', top: true },
          { label: 'Hare (H)', detail: fast ?? 'null' },
          { label: 'Phase', detail: phase },
        ],
        aux: [
          { label: 'Phase', value: phase, tone: auxTone },
          { label: 'Rounds', value: String(rounds) },
          { label: 'Entry', value: entryNode ?? '—', tone: entryNode ? 'good' : 'default' },
        ],
      };
    };

    let slow: string | null = input.head;
    let fast: string | null = input.head;
    let rounds = 0;

    steps.push({
      title: `Place both runners on ${input.head}`,
      caption: `Tortoise (slow) and Hare (fast) both start on head node ${input.head}.`,
      codeLine: 1,
      scene: buildScene({ slow, fast, phase: 'Race (1x vs 2x)', rounds }),
    });

    let meetingNode: string | null = null;

    while (fast !== null && nextOf.get(fast) !== null) {
      const fastMid: string | null = nextOf.get(fast) ?? null;
      const nextFast: string | null = fastMid ? (nextOf.get(fastMid) ?? null) : null;
      const nextSlow: string | null = slow ? (nextOf.get(slow) ?? null) : null;

      const traversed: [string, string][] = [];
      if (slow && nextSlow) traversed.push([slow, nextSlow]);
      if (fast && fastMid) traversed.push([fast, fastMid]);
      if (fastMid && nextFast) traversed.push([fastMid, nextFast]);

      slow = nextSlow;
      fast = nextFast;
      rounds += 1;
      if (slow) visited.add(slow);
      if (fastMid) visited.add(fastMid);
      if (fast) visited.add(fast);

      if (slow !== null && slow === fast) {
        meetingNode = slow;
        steps.push({
          title: `Round ${rounds}: runners collide at ${slow}`,
          caption: `Tortoise stepped to ${slow} and Hare bounded twice to ${fast}. Landing on the same stone proves a cycle exists.`,
          codeLine: 4,
          scene: buildScene({
            slow,
            fast,
            phase: 'Cycle Caught',
            rounds,
            activeEdges: traversed,
            auxTone: 'highlight',
          }),
        });
        break;
      }

      steps.push({
        title: `Round ${rounds}: T -> ${slow ?? 'null'}, H -> ${fast ?? 'null'}`,
        caption: `Tortoise advances 1 hop to ${slow ?? 'null'}; Hare leaps 2 hops to ${fast ?? 'null'}.`,
        codeLine: 3,
        scene: buildScene({
          slow,
          fast,
          phase: 'Race (1x vs 2x)',
          rounds,
          activeEdges: traversed,
        }),
      });
    }

    if (meetingNode === null) {
      steps.push({
        title: 'Hare hit null — no cycle',
        caption: `Fast pointer reached the end of the chain after ${rounds} round(s), so the list has no cycle.`,
        codeLine: 5,
        scene: buildScene({
          slow,
          fast: null,
          phase: 'Acyclic (Done)',
          rounds,
          auxTone: 'good',
        }),
      });

      return {
        steps,
        output: { hasCycle: false, meetingNode: null, entryNode: null, rounds },
      };
    }

    slow = input.head;
    steps.push({
      title: `Reset Tortoise to ${input.head}`,
      caption: `Keep Hare at meeting stone ${fast} and move Tortoise back to ${input.head}. Now both walk 1 hop per step.`,
      codeLine: 6,
      scene: buildScene({
        slow,
        fast,
        phase: 'Find Entry (1x vs 1x)',
        rounds,
        auxTone: 'highlight',
      }),
    });

    while (slow !== fast) {
      const nextSlow: string | null = slow ? (nextOf.get(slow) ?? null) : null;
      const nextFast: string | null = fast ? (nextOf.get(fast) ?? null) : null;
      const activeEdges: [string, string][] = [];
      if (slow && nextSlow) activeEdges.push([slow, nextSlow]);
      if (fast && nextFast) activeEdges.push([fast, nextFast]);

      slow = nextSlow;
      fast = nextFast;
      rounds += 1;

      steps.push({
        title: slow === fast ? `Meet at cycle entry ${slow}` : `Walk 1 hop: T -> ${slow}, H -> ${fast}`,
        caption:
          slow === fast
            ? `Both runners step onto ${slow} together — that stone is the exact entrance to the cycle.`
            : `Both runners advance 1 hop (T to ${slow}, H to ${fast}) closing the gap toward the cycle gate.`,
        codeLine: slow === fast ? 7 : 6,
        scene: buildScene({
          slow,
          fast,
          phase: slow === fast ? 'Entry Found' : 'Find Entry (1x vs 1x)',
          rounds,
          activeEdges,
          entryNode: slow === fast ? slow : null,
          auxTone: slow === fast ? 'good' : 'highlight',
        }),
      });
    }

    if (steps[steps.length - 1].codeLine !== 7) {
      steps.push({
        title: `Entry node is ${slow}`,
        caption: `Tortoise and Hare are already together at ${slow}, so ${slow} itself is the loop entry.`,
        codeLine: 7,
        scene: buildScene({
          slow,
          fast,
          phase: 'Entry Found',
          rounds,
          entryNode: slow,
          auxTone: 'good',
        }),
      });
    }

    return {
      steps,
      output: {
        hasCycle: true,
        meetingNode,
        entryNode: slow,
        rounds,
      },
    };
  },
};
