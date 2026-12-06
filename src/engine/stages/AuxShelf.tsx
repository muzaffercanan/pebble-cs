import type { AuxItem } from '../types';

interface AuxShelfProps {
  items?: AuxItem[];
}

export function AuxShelf({ items }: AuxShelfProps) {
  if (!items || items.length === 0) return null;

  return (
    <div className="aux-shelf" aria-label="Algorithm state variables">
      {items.map((item) => (
        <div
          key={`${item.label}-${item.value}`}
          className={`aux-pill ${
            item.tone === 'highlight'
              ? 'aux-pill--highlight'
              : item.tone === 'good'
                ? 'aux-pill--good'
                : ''
          }`}
        >
          <span className="aux-pill__label">{item.label}</span>
          <span className="aux-pill__value">{item.value}</span>
        </div>
      ))}
    </div>
  );
}
