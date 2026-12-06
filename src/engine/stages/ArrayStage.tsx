import type { ArrayScene } from '../types';
import { AuxShelf } from './AuxShelf';

interface ArrayStageProps {
  scene: ArrayScene;
}

export function ArrayStage({ scene }: ArrayStageProps) {
  const pointersByIndex = new Map<number, { label: string; tone?: string }[]>();
  for (const ptr of scene.pointers ?? []) {
    const existing = pointersByIndex.get(ptr.index) ?? [];
    existing.push({ label: ptr.label, tone: ptr.tone });
    pointersByIndex.set(ptr.index, existing);
  }

  return (
    <div className="array-stage">
      <div className="array-row" role="list" aria-label="Array blocks">
        {scene.values.map((val, idx) => {
          const state = scene.states[idx] ?? 'idle';
          const pins = pointersByIndex.get(idx) ?? [];
          return (
            <div key={idx} className="array-slot" role="listitem">
              {pins.length > 0 && (
                <div className="pointer-stack">
                  {pins.map((pin) => (
                    <span
                      key={pin.label}
                      className={`pointer-pin ${pin.tone ? `pointer-pin--${pin.tone}` : ''}`}
                    >
                      {pin.label}
                    </span>
                  ))}
                </div>
              )}
              <div className={`array-tile array-tile--${state}`}>{val}</div>
              <span className="array-index">[{idx}]</span>
            </div>
          );
        })}
      </div>
      <AuxShelf items={scene.aux} />
    </div>
  );
}
