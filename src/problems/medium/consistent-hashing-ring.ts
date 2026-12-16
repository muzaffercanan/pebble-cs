import type {
  AnimationStep,
  AuxItem,
  GraphEdgeState,
  GraphEdgeView,
  GraphNodeState,
  GraphNodeView,
  ProblemDefinition,
} from '../../engine/types';

export interface RingPoint {
  id: string;
  angle: number;
}

export interface ConsistentHashInput {
  servers: RingPoint[];
  keys: RingPoint[];
  addServer?: RingPoint;
}

export interface ConsistentHashOutput {
  assignments: Record<string, string>;
  movedKeys: number;
}

const PSEUDOCODE = [
  'place each server S at hash(S) on ring [0..359]',
  'for each key K:',
  '  pos = hash(K)',
  '  walk clockwise from pos to first server S',
  '  assign K -> S',
  'on add(S_new): remap only keys in (prev(S_new), S_new]',
];

const CX = 280;
const CY = 154;
const RING_RX = 216;
const RING_RY = 96;

function polarToXY(angle: number): { x: number; y: number } {
  const rad = ((angle - 90) * Math.PI) / 180;
  return {
    x: Math.round(CX + RING_RX * Math.cos(rad)),
    y: Math.round(CY + RING_RY * Math.sin(rad)),
  };
}

/**
 * Gently relaxes visual angles around the clock face so close hash values
 * (e.g. 210° and 225°) keep their clockwise order without overlapping circles or badges.
 */
function spreadVisualAngles(angles: number[], minGap = 43): number[] {
  const n = angles.length;
  if (n <= 1) return [...angles];
  const gap = Math.min(minGap, Math.floor(360 / n) - 2);
  const out = [...angles];
  for (let pass = 0; pass < 16; pass++) {
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      let diff = out[next] - out[i];
      if (next === 0) diff += 360;
      if (diff < gap) {
        const push = (gap - diff) / 2;
        out[i] = (out[i] - push + 360) % 360;
        out[next] = (out[next] + push) % 360;
      }
    }
  }
  return out;
}

function findOwner(keyAngle: number, servers: RingPoint[]): RingPoint {
  const sorted = [...servers].sort((a, b) => a.angle - b.angle);
  return sorted.find((s) => s.angle >= keyAngle) ?? sorted[0];
}

function buildRingScene(
  servers: RingPoint[],
  keys: RingPoint[],
  nodeStates: Record<string, GraphNodeState>,
  highlightEdges: Set<string>,
  assignments: Record<string, string>,
  aux: AuxItem[],
) {
  const combined = [
    ...servers.map((s) => ({ ...s, isServer: true })),
    ...keys.map((k) => ({ ...k, isServer: false })),
  ].sort((a, b) => a.angle - b.angle);

  const visualAngles = spreadVisualAngles(combined.map((item) => item.angle));
  const nodes: GraphNodeView[] = combined.map((item, idx) => {
    const { x, y } = polarToXY(visualAngles[idx]);
    return {
      id: item.id,
      label: item.id,
      x,
      y,
      badge: `${item.angle}°`,
      state: nodeStates[item.id] ?? (item.isServer ? 'settled' : 'unvisited'),
    };
  });

  const edges: GraphEdgeView[] = combined.map((item, idx) => {
    const next = combined[(idx + 1) % combined.length];
    const edgeKey = `${item.id}->${next.id}`;
    const state: GraphEdgeState = highlightEdges.has(edgeKey) ? 'path' : 'idle';
    return {
      from: item.id,
      to: next.id,
      directed: true,
      state,
    };
  });

  const trayItems = Object.entries(assignments).map(([k, s]) => ({
    label: `${k} -> ${s}`,
  }));

  return {
    kind: 'graph' as const,
    nodes,
    edges,
    trayTitle: 'Key Ownership',
    trayItems,
    aux,
  };
}

function clockwiseEdgeSet(
  orderedIds: string[],
  startId: string,
  endId: string,
): Set<string> {
  const edges = new Set<string>();
  const startIdx = orderedIds.indexOf(startId);
  if (startIdx === -1) return edges;
  let cur = startIdx;
  for (let guard = 0; guard < orderedIds.length; guard++) {
    const next = (cur + 1) % orderedIds.length;
    edges.add(`${orderedIds[cur]}->${orderedIds[next]}`);
    if (orderedIds[next] === endId) break;
    cur = next;
  }
  return edges;
}

export const consistentHashingRing: ProblemDefinition<
  ConsistentHashInput,
  ConsistentHashOutput
> = {
  slug: 'consistent-hashing-ring',
  title: 'Consistent Hashing Server Ring',
  hook: 'Map keys to servers along a circular hash ring so adding a node only moves keys from its immediate clockwise neighbor.',
  course: 'databases',
  difficulty: 'medium',
  stageKind: 'graph',
  intuition:
    'Imagine placing both servers and data keys around a clock face using the same hash function. Every key belongs to the first server you meet walking clockwise, so dropping a new server onto the clock only steals keys from the single arc right behind it instead of reshuffling the whole cluster.',
  timeComplexity: 'O(log N) per lookup',
  spaceComplexity: 'O(N + K)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'scale-out',
      label: 'Add S4 at 225° (minimal move)',
      input: {
        servers: [
          { id: 'S1', angle: 30 },
          { id: 'S2', angle: 150 },
          { id: 'S3', angle: 270 },
        ],
        keys: [
          { id: 'K1', angle: 10 },
          { id: 'K2', angle: 95 },
          { id: 'K3', angle: 210 },
          { id: 'K4', angle: 320 },
        ],
        addServer: { id: 'S4', angle: 225 },
      },
    },
    {
      id: 'wrap-around',
      label: 'Wrap past 360° & add S4',
      input: {
        servers: [
          { id: 'S1', angle: 60 },
          { id: 'S2', angle: 180 },
          { id: 'S3', angle: 290 },
        ],
        keys: [
          { id: 'K1', angle: 330 },
          { id: 'K2', angle: 20 },
          { id: 'K3', angle: 140 },
        ],
        addServer: { id: 'S4', angle: 350 },
      },
    },
    {
      id: 'balanced',
      label: '4-server lookup only',
      input: {
        servers: [
          { id: 'S1', angle: 45 },
          { id: 'S2', angle: 135 },
          { id: 'S3', angle: 225 },
          { id: 'S4', angle: 315 },
        ],
        keys: [
          { id: 'K1', angle: 15 },
          { id: 'K2', angle: 100 },
          { id: 'K3', angle: 200 },
          { id: 'K4', angle: 290 },
        ],
      },
    },
  ],
  generate(input) {
    const activeServers = [...input.servers];
    const placedKeys: RingPoint[] = [];
    const assignments: Record<string, string> = {};
    const steps: AnimationStep[] = [];

    const initialStates: Record<string, GraphNodeState> = {};
    for (const s of activeServers) initialStates[s.id] = 'settled';

    steps.push({
      title: 'Place servers on the hash ring',
      caption: `Hash ${activeServers.length} servers onto the 360-degree ring before routing any keys.`,
      codeLine: 1,
      scene: buildRingScene(
        activeServers,
        placedKeys,
        initialStates,
        new Set(),
        assignments,
        [
          { label: 'Servers', value: String(activeServers.length) },
          { label: 'Keys Mapped', value: `0/${input.keys.length}` },
        ],
      ),
    });

    for (const key of input.keys) {
      placedKeys.push(key);
      const owner = findOwner(key.angle, activeServers);
      assignments[key.id] = owner.id;

      const orderedIds = [...activeServers, ...placedKeys]
        .sort((a, b) => a.angle - b.angle)
        .map((p) => p.id);
      const edgeHighlight = clockwiseEdgeSet(orderedIds, key.id, owner.id);

      const states: Record<string, GraphNodeState> = {};
      for (const s of activeServers) {
        states[s.id] = s.id === owner.id ? 'path' : 'settled';
      }
      for (const k of placedKeys) {
        states[k.id] = k.id === key.id ? 'current' : 'frontier';
      }

      const wrapped = owner.angle < key.angle;
      steps.push({
        title: `Route ${key.id} (${key.angle}°) to ${owner.id}`,
        caption: wrapped
          ? `Walking clockwise from ${key.id} at ${key.angle}° wraps past 360° and lands on ${owner.id} (${owner.angle}°).`
          : `Walking clockwise from ${key.id} at ${key.angle}° reaches ${owner.id} (${owner.angle}°) first.`,
        codeLine: 4,
        scene: buildRingScene(
          activeServers,
          placedKeys,
          states,
          edgeHighlight,
          assignments,
          [
            { label: 'Active Key', value: `${key.id} @ ${key.angle}°`, tone: 'highlight' },
            { label: 'Owner', value: `${owner.id} @ ${owner.angle}°`, tone: 'good' },
          ],
        ),
      });
    }

    let movedKeys = 0;
    if (input.addServer) {
      const added = input.addServer;
      activeServers.push(added);

      const movedIds: string[] = [];
      for (const key of placedKeys) {
        const prevOwner = assignments[key.id];
        const nextOwner = findOwner(key.angle, activeServers).id;
        if (nextOwner !== prevOwner) {
          assignments[key.id] = nextOwner;
          movedIds.push(key.id);
          movedKeys++;
        }
      }

      const orderedIds = [...activeServers, ...placedKeys]
        .sort((a, b) => a.angle - b.angle)
        .map((p) => p.id);
      const highlightEdges = new Set<string>();
      for (const kId of movedIds) {
        for (const e of clockwiseEdgeSet(orderedIds, kId, added.id)) {
          highlightEdges.add(e);
        }
      }

      const states: Record<string, GraphNodeState> = {};
      for (const s of activeServers) {
        states[s.id] = s.id === added.id ? 'current' : 'settled';
      }
      for (const k of placedKeys) {
        states[k.id] = movedIds.includes(k.id) ? 'path' : 'frontier';
      }

      steps.push({
        title: `Add ${added.id} (${added.angle}°) and remap`,
        caption:
          movedIds.length > 0
            ? `Inserting ${added.id} only remaps ${movedIds.join(', ')} (${movedKeys}/${placedKeys.length} keys); all other keys keep their server.`
            : `Inserting ${added.id} at ${added.angle}° does not intercept any existing key, so 0 keys move.`,
        codeLine: 6,
        scene: buildRingScene(
          activeServers,
          placedKeys,
          states,
          highlightEdges,
          assignments,
          [
            { label: 'New Server', value: `${added.id} @ ${added.angle}°`, tone: 'highlight' },
            { label: 'Keys Moved', value: `${movedKeys}/${placedKeys.length}`, tone: 'good' },
          ],
        ),
      });
    }

    const finalStates: Record<string, GraphNodeState> = {};
    for (const s of activeServers) finalStates[s.id] = 'settled';
    for (const k of placedKeys) finalStates[k.id] = 'path';

    steps.push({
      title: 'Ring routing settled',
      caption: `All ${placedKeys.length} keys are assigned across ${activeServers.length} servers with ${movedKeys} key${movedKeys === 1 ? '' : 's'} moved during scaling.`,
      codeLine: 5,
      scene: buildRingScene(
        activeServers,
        placedKeys,
        finalStates,
        new Set(),
        assignments,
        [
          { label: 'Servers', value: String(activeServers.length) },
          { label: 'Keys', value: String(placedKeys.length) },
          { label: 'Moved', value: String(movedKeys), tone: 'good' },
        ],
      ),
    });

    return {
      steps,
      output: { assignments, movedKeys },
    };
  },
};
