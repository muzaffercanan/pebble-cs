import type { GraphNodeState, TreeScene } from '../types';
import { AuxShelf } from './AuxShelf';

interface TreeStageProps {
  scene: TreeScene;
}

const NODE_FILL: Record<GraphNodeState, string> = {
  unvisited: '#fffdf8',
  frontier: '#bee3f8',
  current: '#fce79b',
  settled: '#b8ebd0',
  path: '#ffd6ba',
};

function badgeFill(badge: string, state: GraphNodeState): string {
  const lower = badge.toLowerCase();
  if (lower === 'red' || lower.includes('full')) return '#ffad9b';
  if (lower === 'end' || state === 'path') return '#b8ebd0';
  if (lower === 'blk') return '#efe6d4';
  return '#fffdf8';
}

export function TreeStage({ scene }: TreeStageProps) {
  const byId = new Map(scene.nodes.map((n) => [n.id, n]));

  let minDist = Infinity;
  for (let i = 0; i < scene.nodes.length; i++) {
    for (let j = i + 1; j < scene.nodes.length; j++) {
      const d = Math.hypot(
        scene.nodes[i].x - scene.nodes[j].x,
        scene.nodes[i].y - scene.nodes[j].y,
      );
      if (d < minDist) minDist = d;
    }
  }
  const radius = minDist < 54 ? 19 : 22;

  let minY = 0;
  let maxY = 270;
  for (const n of scene.nodes) {
    const halfH = n.label.length > 3 ? 19 : radius;
    const topEdge = n.y - (n.badge ? halfH + 22 : halfH + 6);
    const botEdge = n.y + halfH + 10;
    if (topEdge < minY) minY = Math.floor(topEdge);
    if (botEdge > maxY) maxY = Math.ceil(botEdge);
  }
  const viewH = maxY - minY;

  return (
    <div className="tree-stage">
      <svg
        className="tree-svg"
        viewBox={`0 ${minY} 560 ${viewH}`}
        role="img"
        aria-label="Tree diagram"
      >
        {scene.nodes.map((node) => {
          if (!node.parentId) return null;
          const parent = byId.get(node.parentId);
          if (!parent) return null;
          const isPath =
            (node.state === 'path' || node.state === 'current') &&
            (parent.state === 'path' || parent.state === 'current' || parent.state === 'settled');
          return (
            <line
              key={`branch-${parent.id}-${node.id}`}
              className="graph-edge-path"
              x1={parent.x}
              y1={parent.y}
              x2={node.x}
              y2={node.y}
              stroke={isPath ? '#246848' : '#231f20'}
              strokeWidth={isPath ? 3.2 : 2.4}
              strokeLinecap="round"
            />
          );
        })}

        {scene.nodes.map((node) => {
          const isWide = node.label.length > 3;
          const pillW = isWide ? Math.max(54, node.label.length * 8.8 + 18) : radius * 2;
          const pillH = isWide ? 38 : radius * 2;
          const halfH = pillH / 2;
          const badgeW = node.badge ? Math.max(30, node.badge.length * 6.8 + 12) : 0;

          return (
            <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
              {isWide ? (
                <>
                  <rect
                    x={-pillW / 2}
                    y={-halfH + 4}
                    width={pillW}
                    height={pillH}
                    rx={13}
                    fill="#231f20"
                  />
                  <rect
                    className="graph-node-circle"
                    x={-pillW / 2}
                    y={-halfH}
                    width={pillW}
                    height={pillH}
                    rx={13}
                    fill={NODE_FILL[node.state]}
                    stroke="#231f20"
                    strokeWidth={2.5}
                  />
                </>
              ) : (
                <>
                  {node.state === 'current' && (
                    <circle
                      cx={0}
                      cy={0}
                      r={radius + 4.5}
                      fill="none"
                      stroke="#8c3d15"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                    />
                  )}
                  <circle cx={0} cy={4} r={radius} fill="#231f20" />
                  <circle
                    className="graph-node-circle"
                    cx={0}
                    cy={0}
                    r={radius}
                    fill={NODE_FILL[node.state]}
                    stroke="#231f20"
                    strokeWidth={2.5}
                  />
                </>
              )}
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily={isWide ? 'JetBrains Mono, monospace' : 'Fredoka, sans-serif'}
                fontSize={isWide ? 12.5 : radius < 22 ? 14 : 15}
                fontWeight={isWide ? 700 : 600}
                fill="#231f20"
              >
                {node.label}
              </text>
              {node.badge && (
                <g transform={`translate(0, ${-(halfH + 12)})`}>
                  <rect
                    x={-badgeW / 2}
                    y={-9}
                    width={badgeW}
                    height={18}
                    rx={8}
                    fill={badgeFill(node.badge, node.state)}
                    stroke="#231f20"
                    strokeWidth={1.4}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize={10}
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

      <AuxShelf items={scene.aux} />
    </div>
  );
}
