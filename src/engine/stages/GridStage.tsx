import type { GridScene } from '../types';
import { AuxShelf } from './AuxShelf';

interface GridStageProps {
  scene: GridScene;
}

export function GridStage({ scene }: GridStageProps) {
  const cols = scene.cells[0]?.length ?? 0;
  const hasRowLabels = Boolean(scene.rowLabels && scene.rowLabels.length > 0);

  const maxRowLabelLen = (scene.rowLabels ?? []).reduce(
    (max, lbl) => Math.max(max, lbl.length),
    0,
  );
  const rowLabelTrack = maxRowLabelLen <= 3 ? '48px' : 'minmax(68px, max-content)';

  const colTracks = Array.from({ length: cols }, (_, cIdx) => {
    let maxLen = scene.colLabels?.[cIdx]?.length ?? 0;
    for (const row of scene.cells) {
      const valLen = String(row[cIdx]?.value ?? '').length;
      if (valLen > maxLen) maxLen = valLen;
    }
    if (maxLen <= 3) return '48px';
    if (maxLen <= 5) return '64px';
    if (maxLen <= 7) return '78px';
    return 'minmax(112px, max-content)';
  });

  const templateCols = hasRowLabels
    ? `${rowLabelTrack} ${colTracks.join(' ')}`
    : colTracks.join(' ');

  return (
    <div className="grid-stage">
      <div className="grid-scroll">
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
                <div
                  className={`grid-header-cell ${maxRowLabelLen > 3 ? 'grid-header-cell--row' : ''}`}
                >
                  {scene.rowLabels?.[rIdx] ?? ''}
                </div>
              )}
              {row.map((cell, cIdx) => {
                const strVal = String(cell.value);
                const compactClass = strVal.length >= 5 ? 'grid-cell--compact' : '';
                return (
                  <div
                    key={`cell-${rIdx}-${cIdx}`}
                    className={`grid-cell grid-cell--${cell.state} ${compactClass}`.trim()}
                    role="gridcell"
                  >
                    {cell.value}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <AuxShelf items={scene.aux} />
    </div>
  );
}
