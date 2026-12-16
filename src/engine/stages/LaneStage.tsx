import type { LaneScene } from '../types';
import { AuxShelf } from './AuxShelf';

interface LaneStageProps {
  scene: LaneScene;
}

const NICE_STEPS = [1, 2, 5, 10, 15, 20, 25, 50, 100];

export function LaneStage({ scene }: LaneStageProps) {
  const span = Math.max(1, scene.maxTime - scene.minTime);
  const rowCount = Math.max(
    1,
    scene.blocks.reduce((maxRow, block) => Math.max(maxRow, block.row + 1), 1),
  );

  const step = NICE_STEPS.find((s) => span / s <= 10) ?? Math.ceil(span / 10);
  const ticks: number[] = [];
  for (let t = scene.minTime; t <= scene.maxTime; t += step) {
    ticks.push(t);
  }
  const lastTick = ticks[ticks.length - 1];
  if (lastTick !== scene.maxTime) {
    if (ticks.length > 1 && (scene.maxTime - lastTick) / span < 0.12) {
      ticks[ticks.length - 1] = scene.maxTime;
    } else {
      ticks.push(scene.maxTime);
    }
  }

  const cursorPct =
    scene.cursorTime !== undefined
      ? Math.max(0, Math.min(100, ((scene.cursorTime - scene.minTime) / span) * 100))
      : undefined;

  const cursorAlignClass =
    cursorPct !== undefined
      ? cursorPct < 10
        ? 'lane-cursor__tag--start'
        : cursorPct > 90
          ? 'lane-cursor__tag--end'
          : ''
      : '';

  return (
    <div className="lane-stage">
      <div className="lane-axis" aria-label="Timeline axis">
        {ticks.map((tick, idx) => {
          const pct = ((tick - scene.minTime) / span) * 100;
          const isFirst = idx === 0;
          const isLast = idx === ticks.length - 1;
          return (
            <span
              key={tick}
              className={`lane-tick ${isFirst ? 'lane-tick--start' : isLast ? 'lane-tick--end' : ''}`}
              style={{ left: `${pct}%` }}
            >
              {tick}
              {scene.unitLabel ?? ''}
            </span>
          );
        })}
      </div>

      <div className={`lane-tracks ${scene.cursorLabel ? 'lane-tracks--has-tag' : ''}`}>
        {ticks.slice(1, -1).map((tick) => {
          const pct = ((tick - scene.minTime) / span) * 100;
          return (
            <div
              key={`guide-${tick}`}
              className="lane-guide"
              style={{ left: `${pct}%` }}
              aria-hidden="true"
            />
          );
        })}

        {cursorPct !== undefined && (
          <div className="lane-cursor" style={{ left: `${cursorPct}%` }}>
            {scene.cursorLabel && (
              <span className={`lane-cursor__tag ${cursorAlignClass}`}>
                {scene.cursorLabel}
              </span>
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
                const showTime = widthPct >= 18;
                const isCompact = widthPct < 12;
                return (
                  <div
                    key={block.id}
                    className={`lane-block lane-block--${block.state} ${isCompact ? 'lane-block--compact' : ''}`}
                    style={{
                      left: `${leftPct}%`,
                      width: `${Math.max(widthPct, 2.5)}%`,
                    }}
                    title={`${block.label} (${block.start}–${block.end}${scene.unitLabel ?? ''})`}
                  >
                    <span className="lane-block__label">{block.label}</span>
                    {showTime && (
                      <span className="lane-block__time">
                        {block.start}–{block.end}
                      </span>
                    )}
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
