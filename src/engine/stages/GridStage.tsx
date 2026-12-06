import type { GridScene } from '../types';
import { AuxShelf } from './AuxShelf';

interface GridStageProps {
  scene: GridScene;
}

export function GridStage({ scene }: GridStageProps) {
  const cols = scene.cells[0]?.length ?? 0;
  const hasRowLabels = Boolean(scene.rowLabels && scene.rowLabels.length > 0);
  const templateCols = hasRowLabels ? `48px repeat(${cols}, 48px)` : `repeat(${cols}, 48px)`;

  return (
    <div className="grid-stage">
      <div
        className="grid-board"
        style={{ gridTemplateColumns: templateCols }}
        role="grid"
        aria-label="2D table grid"
      >
        {scene.colLabels && (
          <>
            {hasRowLabels && <div className="grid-header-cell" />}
            {scene.colLabels.map((label, idx) => (
              <div key={`col-${idx}`} className="grid-header-cell">
                {label}
              </div>
            ))}
          </>
        )}

        {scene.cells.map((row, rIdx) => (
          <div key={`row-wrap-${rIdx}`} style={{ display: 'contents' }}>
            {hasRowLabels && (
              <div className="grid-header-cell">{scene.rowLabels?.[rIdx] ?? ''}</div>
            )}
            {row.map((cell, cIdx) => (
              <div
                key={`cell-${rIdx}-${cIdx}`}
                className={`grid-cell grid-cell--${cell.state}`}
                role="gridcell"
              >
                {cell.value}
              </div>
            ))}
          </div>
        ))}
      </div>

      <AuxShelf items={scene.aux} />
    </div>
  );
}
