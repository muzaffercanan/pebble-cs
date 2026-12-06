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

export function GraphStage({ scene }: GraphStageProps) {
  const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="graph-stage">
        <svg
          className="graph-svg"
          viewBox="0 0 560 280"
          role="img"
          aria-label="Interactive graph diagram"
        >
          <defs>
            <marker
              id="arrow-ink"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#231f20" />
            </marker>
          </defs>

          {/* Edges */}
          {scene.edges.map((edge) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            if (!from || !to) return null;

            const style = EDGE_STROKE[edge.state];
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const dist = Math.hypot(dx, dy) || 1;
            const pad = 26;
            const x1 = from.x + (dx / dist) * pad;
            const y1 = from.y + (dy / dist) * pad;
            const x2 = to.x - (dx / dist) * pad;
            const y2 = to.y - (dy / dist) * pad;
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;

            return (
              <g key={`${edge.from}-${edge.to}`}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={style.color}
                  strokeWidth={style.width}
                  strokeLinecap="round"
                  markerEnd={edge.directed ? 'url(#arrow-ink)' : undefined}
                />
                {edge.weight !== undefined && (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect
                      x={-13}
                      y={-11}
                      width={26}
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
                      {edge.weight}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {scene.nodes.map((node) => (
            <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
              {/* Tactile offset shadow */}
              <circle cx={0} cy={4} r={24} fill="#231f20" />
              <circle
                cx={0}
                cy={0}
                r={24}
                fill={NODE_FILL[node.state]}
                stroke="#231f20"
                strokeWidth={2.5}
              />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily="Fredoka, sans-serif"
                fontSize={16}
                fontWeight={600}
                fill="#231f20"
              >
                {node.label}
              </text>
              {node.badge !== undefined && (
                <g transform="translate(0, -34)">
                  <rect
                    x={-20}
                    y={-10}
                    width={40}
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
          ))}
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
