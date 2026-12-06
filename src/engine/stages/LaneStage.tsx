import type { LaneScene } from '../types';
import { AuxShelf } from './AuxShelf';

interface LaneStageProps {
  scene: LaneScene;
}

export function LaneStage({ scene }: LaneStageProps) {
  const span = Math.max(1, scene.maxTime - scene.minTime);
  const rowCount = Math.max(
    1,
    scene.blocks.reduce((maxRow, block) => Math.max(maxRow, block.row + 1), 1),
  );

  const ticks: number[] = [];
  const step = span <= 14 ? 1 : span <= 24 ? 2 : 4;
  for (let t = scene.minTime; t <= scene.maxTime; t += step) {
    ticks.push(t);
  }
  if (ticks[ticks.length - 1] !== scene.maxTime) {
    ticks.push(scene.maxTime);
  }

  const cursorPct =
    scene.cursorTime !== undefined
      ? ((scene.cursorTime - scene.minTime) / span) * 100
      : undefined;

  return (
    <div className="lane-stage">
      <div className="lane-axis" aria-label="Timeline axis">
        {ticks.map((tick) => (
          <span key={tick}>
            {tick}
            {scene.unitLabel ?? ''}
          </span>
        ))}
      </div>

      <div className="lane-tracks">
        {cursorPct !== undefined && (
          <div className="lane-cursor" style={{ left: `${cursorPct}%` }}>
            {scene.cursorLabel && (
              <span className="lane-cursor__tag">{scene.cursorLabel}</span>
            )}
          </div>
        )}

        {Array.from({ length: rowCount }).map((_, rowIdx) => {
          const rowBlocks = scene.blocks.filter((b) => b.row === rowIdx);
          return (
            <div key={rowIdx} className="lane-row">
              {rowBlocks.map((block) => {
                const leftPct = ((block.start - scene.minTime) / span) * 100;
                const widthPct = ((block.end - block.start) / span) * 100;
                return (
                  <div
                    key={block.id}
                    className={`lane-block lane-block--${block.state}`}
                    style={{
                      left: `${leftPct}%`,
                      width: `${Math.max(widthPct, 4)}%`,
                    }}
                    title={`${block.label} (${block.start}–${block.end})`}
                  >
                    <span>{block.label}</span>
                    <span className="lane-block__time">
                      {block.start}–{block.end}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <AuxShelf items={scene.aux} />
    </div>
  );
}
