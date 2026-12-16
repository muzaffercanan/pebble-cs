import type { GraphEdgeState, GraphNodeState, GraphScene } from '../types';
import { AuxShelf } from './AuxShelf';

interface GraphStageProps {
  scene: GraphScene;
}

const NODE_FILL: Record<GraphNodeState, string> = {
  unvisited: '#fffdf8',
  frontier: '#bee3f8',
  current: '#fce79b',
  settled: '#b8ebd0',
  path: '#ffd6ba',
};

const EDGE_STROKE: Record<GraphEdgeState, { color: string; width: number }> = {
  idle: { color: '#b7ab9a', width: 2.5 },
  checking: { color: '#8c3d15', width: 4 },
  relaxed: { color: '#1e5375', width: 4 },
  path: { color: '#246848', width: 5 },
};

const NODE_RADIUS = 24;

function chooseSelfLoopAngle(
  node: GraphScene['nodes'][number],
  edges: GraphScene['edges'],
  nodeMap: Map<string, GraphScene['nodes'][number]>,
): number {
  const incidentAngles: number[] = [];
  for (const e of edges) {
    if (e.from === e.to) continue;
    if (e.from === node.id) {
      const other = nodeMap.get(e.to);
      if (other) incidentAngles.push(Math.atan2(other.y - node.y, other.x - node.x));
    } else if (e.to === node.id) {
      const other = nodeMap.get(e.from);
      if (other) incidentAngles.push(Math.atan2(other.y - node.y, other.x - node.x));
    }
  }

  const candidates = [-Math.PI / 2, Math.PI, 0, Math.PI / 2];
  let bestAngle = -Math.PI / 2;
  let bestScore = -Infinity;

  for (const angle of candidates) {
    let score = 0;
    // Avoid top badge if present
    if (angle === -Math.PI / 2 && node.badge !== undefined) score -= 120;
    // Stay inside viewBox (560 x 280)
    const apexX = node.x + Math.cos(angle) * 62;
    const apexY = node.y + Math.sin(angle) * 62;
    if (apexX < 26 || apexX > 534 || apexY < 22 || apexY > 258) score -= 200;
    // Maximize angular clearance from incident edges
    if (incidentAngles.length > 0) {
      let minDiff = Math.PI;
      for (const ia of incidentAngles) {
        const diff = Math.abs(Math.atan2(Math.sin(angle - ia), Math.cos(angle - ia)));
        if (diff < minDiff) minDiff = diff;
      }
      score += minDiff * 30;
    }
    if (score > bestScore) {
      bestScore = score;
      bestAngle = angle;
    }
  }
  return bestAngle;
}

export function GraphStage({ scene }: GraphStageProps) {
  const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));
  const directedKeys = new Set(
    scene.edges.filter((e) => e.from !== e.to).map((e) => `${e.from}->${e.to}`),
  );
  const hasTray = Boolean(scene.trayTitle);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className={`graph-stage ${hasTray ? '' : 'graph-stage--solo'}`.trim()}>
        <svg
          className="graph-svg"
          viewBox="0 0 560 280"
          role="img"
          aria-label="Interactive graph diagram"
        >
          <defs>
            {(Object.keys(EDGE_STROKE) as GraphEdgeState[]).map((st) => (
              <marker
                key={st}
                id={`arrow-${st}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path
                  d="M 0 1 L 10 5 L 0 9 z"
                  fill={st === 'idle' ? '#231f20' : EDGE_STROKE[st].color}
                />
              </marker>
            ))}
          </defs>

          {/* Edges */}
          {scene.edges.map((edge, eIdx) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            if (!from || !to) return null;

            const style = EDGE_STROKE[edge.state];
            const marker = edge.directed ? `url(#arrow-${edge.state})` : undefined;
            const weightStr = edge.weight !== undefined ? String(edge.weight) : null;
            const weightW = weightStr ? Math.max(26, weightStr.length * 7.2 + 12) : 26;

            // Self-loop rendering
            if (edge.from === edge.to) {
              const theta = chooseSelfLoopAngle(from, scene.edges, nodeMap);
              const spread = 0.44;
              const startR = NODE_RADIUS + 2;
              const endR = NODE_RADIUS + 3;
              const sx = from.x + Math.cos(theta - spread) * startR;
              const sy = from.y + Math.sin(theta - spread) * startR;
              const ex = from.x + Math.cos(theta + spread) * endR;
              const ey = from.y + Math.sin(theta + spread) * endR;
              const ctrlR = NODE_RADIUS + 46;
              const c1x = from.x + Math.cos(theta - 0.65) * ctrlR;
              const c1y = from.y + Math.sin(theta - 0.65) * ctrlR;
              const c2x = from.x + Math.cos(theta + 0.65) * ctrlR;
              const c2y = from.y + Math.sin(theta + 0.65) * ctrlR;
              const labelX = from.x + Math.cos(theta) * (NODE_RADIUS + 34);
              const labelY = from.y + Math.sin(theta) * (NODE_RADIUS + 34);

              return (
                <g key={`${edge.from}-${edge.to}-${eIdx}`}>
                  <path
                    className="graph-edge-path"
                    d={`M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${ex} ${ey}`}
                    fill="none"
                    stroke={style.color}
                    strokeWidth={style.width}
                    strokeLinecap="round"
                    markerEnd={marker}
                  />
                  {weightStr !== null && (
                    <g transform={`translate(${labelX}, ${labelY})`}>
                      <rect
                        x={-weightW / 2}
                        y={-11}
                        width={weightW}
                        height={22}
                        rx={7}
                        fill={edge.state === 'idle' ? '#fbf7ee' : '#fce79b'}
                        stroke="#231f20"
                        strokeWidth={1.5}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontFamily="JetBrains Mono, monospace"
                        fontSize={11}
                        fontWeight={700}
                        fill="#231f20"
                      >
                        {weightStr}
                      </text>
                    </g>
                  )}
                </g>
              );
            }

            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const dist = Math.hypot(dx, dy) || 1;
            const pad = Math.min(26, Math.max(0, dist / 2 - 4));
            const isBidir = directedKeys.has(`${edge.to}->${edge.from}`);

            // Check if straight edge passes through an unrelated third node
            let blockingNode: GraphScene['nodes'][number] | null = null;
            if (!isBidir) {
              const len2 = dx * dx + dy * dy;
              for (const c of scene.nodes) {
                if (c.id === edge.from || c.id === edge.to) continue;
                const t = ((c.x - from.x) * dx + (c.y - from.y) * dy) / len2;
                if (t > 0.08 && t < 0.92) {
                  const px = from.x + t * dx;
                  const py = from.y + t * dy;
                  if (Math.hypot(c.x - px, c.y - py) < 30) {
                    blockingNode = c;
                    break;
                  }
                }
              }
            }

            const nx = -dy / dist;
            const ny = dx / dist;
            let curveOffset = 0;

            if (isBidir) {
              curveOffset = 28;
            } else if (blockingNode) {
              const mag = Math.min(82, Math.max(58, dist * 0.26));
              const midBaseX = (from.x + to.x) / 2;
              const midBaseY = (from.y + to.y) / 2;
              const optPosY = midBaseY + ny * mag;
              const optNegY = midBaseY - ny * mag;
              // Pick the side that stays well inside the SVG (and prefers curving downward below badges)
              const posInside = optPosY >= 32 && optPosY <= 258;
              const negInside = optNegY >= 32 && optNegY <= 258;
              if (posInside && !negInside) {
                curveOffset = mag;
              } else if (negInside && !posInside) {
                curveOffset = -mag;
              } else {
                const posDist = Math.hypot(midBaseX + nx * mag - blockingNode.x, optPosY - blockingNode.y);
                const negDist = Math.hypot(midBaseX - nx * mag - blockingNode.x, optNegY - blockingNode.y);
                if (Math.abs(posDist - negDist) < 4) {
                  curveOffset = optPosY >= optNegY ? mag : -mag;
                } else {
                  curveOffset = posDist >= negDist ? mag : -mag;
                }
              }
            }

            if (curveOffset !== 0) {
              const cx = (from.x + to.x) / 2 + nx * curveOffset;
              const cy = (from.y + to.y) / 2 + ny * curveOffset;
              const d1 = Math.hypot(cx - from.x, cy - from.y) || 1;
              const d2 = Math.hypot(cx - to.x, cy - to.y) || 1;
              const x1 = from.x + ((cx - from.x) / d1) * pad;
              const y1 = from.y + ((cy - from.y) / d1) * pad;
              const x2 = to.x + ((cx - to.x) / d2) * pad;
              const y2 = to.y + ((cy - to.y) / d2) * pad;
              const midX = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
              const midY = 0.25 * y1 + 0.5 * cy + 0.25 * y2;

              return (
                <g key={`${edge.from}-${edge.to}-${eIdx}`}>
                  <path
                    className="graph-edge-path"
                    d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                    fill="none"
                    stroke={style.color}
                    strokeWidth={style.width}
                    strokeLinecap="round"
                    markerEnd={marker}
                  />
                  {weightStr !== null && (
                    <g transform={`translate(${midX}, ${midY})`}>
                      <rect
                        x={-weightW / 2}
                        y={-11}
                        width={weightW}
                        height={22}
                        rx={7}
                        fill={edge.state === 'idle' ? '#fbf7ee' : '#fce79b'}
                        stroke="#231f20"
                        strokeWidth={1.5}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontFamily="JetBrains Mono, monospace"
                        fontSize={11}
                        fontWeight={700}
                        fill="#231f20"
                      >
                        {weightStr}
                      </text>
                    </g>
                  )}
                </g>
              );
            }

            const x1 = from.x + (dx / dist) * pad;
            const y1 = from.y + (dy / dist) * pad;
            const x2 = to.x - (dx / dist) * pad;
            const y2 = to.y - (dy / dist) * pad;
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;

            return (
              <g key={`${edge.from}-${edge.to}-${eIdx}`}>
                <line
                  className="graph-edge-path"
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={style.color}
                  strokeWidth={style.width}
                  strokeLinecap="round"
                  markerEnd={marker}
                />
                {weightStr !== null && (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect
                      x={-weightW / 2}
                      y={-11}
                      width={weightW}
                      height={22}
                      rx={7}
                      fill={edge.state === 'idle' ? '#fbf7ee' : '#fce79b'}
                      stroke="#231f20"
                      strokeWidth={1.5}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize={11}
                      fontWeight={700}
                      fill="#231f20"
                    >
                      {weightStr}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {scene.nodes.map((node) => {
            const badgeW = node.badge !== undefined ? Math.max(40, node.badge.length * 7.2 + 14) : 40;
            return (
              <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                {node.state === 'current' && (
                  <circle
                    cx={0}
                    cy={0}
                    r={NODE_RADIUS + 5}
                    fill="none"
                    stroke="#8c3d15"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                )}
                {/* Tactile offset shadow */}
                <circle cx={0} cy={4} r={NODE_RADIUS} fill="#231f20" />
                <circle
                  className="graph-node-circle"
                  cx={0}
                  cy={0}
                  r={NODE_RADIUS}
                  fill={NODE_FILL[node.state]}
                  stroke="#231f20"
                  strokeWidth={2.5}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontFamily="Fredoka, sans-serif"
                  fontSize={node.label.length >= 4 ? 13 : 16}
                  fontWeight={600}
                  fill="#231f20"
                >
                  {node.label}
                </text>
                {node.badge !== undefined && (
                  <g transform="translate(0, -34)">
                    <rect
                      x={-badgeW / 2}
                      y={-10}
                      width={badgeW}
                      height={20}
                      rx={9}
                      fill={node.state === 'settled' || node.state === 'path' ? '#b8ebd0' : '#fffdf8'}
                      stroke="#231f20"
                      strokeWidth={1.5}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize={11}
                      fontWeight={700}
                      fill="#231f20"
                    >
                      {node.badge}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {scene.trayTitle && (
          <aside className="graph-tray" aria-label={scene.trayTitle}>
            <h4 className="graph-tray__title">{scene.trayTitle}</h4>
            <div className="tray-list">
              {scene.trayItems && scene.trayItems.length > 0 ? (
                scene.trayItems.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className={`tray-item ${item.top ? 'tray-item--top' : ''}`}
                  >
                    <span>{item.label}</span>
                    {item.detail && <span>{item.detail}</span>}
                  </div>
                ))
              ) : (
                <span className="tray-empty">Empty tray</span>
              )}
            </div>
          </aside>
        )}
      </div>

      <AuxShelf items={scene.aux} />
    </div>
  );
}
