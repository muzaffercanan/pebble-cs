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

export function TreeStage({ scene }: TreeStageProps) {
  const byId = new Map(scene.nodes.map((n) => [n.id, n]));

  return (
    <div className="tree-stage">
      <svg className="tree-svg" viewBox="0 0 560 270" role="img" aria-label="Tree diagram">
        {scene.nodes.map((node) => {
          if (!node.parentId) return null;
          const parent = byId.get(node.parentId);
          if (!parent) return null;
          return (
            <line
              key={`branch-${parent.id}-${node.id}`}
              x1={parent.x}
              y1={parent.y}
              x2={node.x}
              y2={node.y}
              stroke="#231f20"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          );
        })}

        {scene.nodes.map((node) => (
          <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
            <circle cx={0} cy={4} r={22} fill="#231f20" />
            <circle
              cx={0}
              cy={0}
              r={22}
              fill={NODE_FILL[node.state]}
              stroke="#231f20"
              strokeWidth={2.5}
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="Fredoka, sans-serif"
              fontSize={15}
              fontWeight={600}
              fill="#231f20"
            >
              {node.label}
            </text>
            {node.badge && (
              <text
                y={-30}
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
                fontSize={11}
                fontWeight={700}
                fill="#5c544f"
              >
                {node.badge}
              </text>
            )}
          </g>
        ))}
      </svg>

      <AuxShelf items={scene.aux} />
    </div>
  );
}
