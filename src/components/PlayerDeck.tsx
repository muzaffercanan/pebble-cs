import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { StageRenderer } from '../engine/StageRenderer';
import { playWoodPop } from '../engine/sound';
import { COURSES, type ProblemDefinition, type StageScene } from '../engine/types';

interface PlayerDeckProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  problem: ProblemDefinition<any, any>;
  positionLabel?: string;
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrevProblem?: () => void;
  onNextProblem?: () => void;
  onRandomProblem?: () => void;
  onComplete?: (slug: string) => void;
}

const SPEEDS = [0.5, 1, 1.5, 2] as const;

const STAGE_LEGENDS: Record<StageScene['kind'], { label: string; swatch: string }[]> = {
  array: [
    { label: 'Active', swatch: 'peach' },
    { label: 'Compare', swatch: 'lemon' },
    { label: 'Found / Sorted', swatch: 'mint' },
    { label: 'Skipped', swatch: 'muted' },
    { label: 'Rejected', swatch: 'coral' },
  ],
  lane: [
    { label: 'Active', swatch: 'lemon' },
    { label: 'Picked / Done', swatch: 'mint' },
    { label: 'Queued', swatch: 'sky' },
    { label: 'Conflict', swatch: 'coral' },
  ],
  graph: [
    { label: 'Current', swatch: 'lemon' },
    { label: 'Frontier', swatch: 'sky' },
    { label: 'Settled', swatch: 'mint' },
    { label: 'Path / Result', swatch: 'peach' },
  ],
  grid: [
    { label: 'Active', swatch: 'lemon' },
    { label: 'Parent / Pivot', swatch: 'sky' },
    { label: 'Done', swatch: 'mint' },
    { label: 'Blocked', swatch: 'coral' },
  ],
  tree: [
    { label: 'Current', swatch: 'lemon' },
    { label: 'Frontier', swatch: 'sky' },
    { label: 'Settled', swatch: 'mint' },
    { label: 'Path / Red', swatch: 'peach' },
  ],
};

export function PlayerDeck({
  problem,
  positionLabel,
  hasPrev,
  hasNext,
  onPrevProblem,
  onNextProblem,
  onRandomProblem,
  onComplete,
}: PlayerDeckProps) {
  const [presetIdx, setPresetIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [soundOn, setSoundOn] = useState(false);

  // Reset state whenever the selected problem changes
  useEffect(() => {
    setPresetIdx(0);
    setStepIdx(0);
    setPlaying(false);
  }, [problem.slug]);

  const activePreset = problem.presets[presetIdx] ?? problem.presets[0];

  const { steps } = useMemo(
    () => problem.generate(activePreset.input),
    [problem, activePreset],
  );

  const clampedStep = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const currentStep = steps[clampedStep];
  const atEnd = clampedStep >= steps.length - 1;
  const progressPct = steps.length > 1 ? (clampedStep / (steps.length - 1)) * 100 : 100;

  useEffect(() => {
    if (atEnd && steps.length > 1 && onComplete) {
      onComplete(problem.slug);
    }
  }, [atEnd, steps.length, problem.slug, onComplete]);

  // Auto-advance timer
  useEffect(() => {
    if (!playing) return;
    if (atEnd) {
      setPlaying(false);
      return;
    }

    const intervalMs = Math.round(1150 / speed);
    const id = window.setTimeout(() => {
      setStepIdx((prev) => {
        const next = Math.min(prev + 1, steps.length - 1);
        if (soundOn) playWoodPop(next);
        return next;
      });
    }, intervalMs);

    return () => window.clearTimeout(id);
  }, [playing, clampedStep, atEnd, speed, steps.length, soundOn]);

  // Keyboard shortcuts: Space, ArrowLeft, ArrowRight, Home, End, R
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (atEnd) {
          setStepIdx(0);
          setPlaying(true);
        } else {
          setPlaying((p) => !p);
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        setStepIdx((prev) => {
          const next = Math.min(prev + 1, steps.length - 1);
          if (soundOn && next !== prev) playWoodPop(next);
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        setStepIdx((prev) => {
          const next = Math.max(prev - 1, 0);
          if (soundOn && next !== prev) playWoodPop(next);
          return next;
        });
      } else if (e.key === 'Home') {
        e.preventDefault();
        setPlaying(false);
        setStepIdx(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setPlaying(false);
        setStepIdx(Math.max(0, steps.length - 1));
      } else if (e.key.toLowerCase() === 'r') {
        setPlaying(false);
        setStepIdx(0);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [atEnd, steps.length, soundOn]);

  const courseLabel =
    COURSES.find((c) => c.id === problem.course)?.label ?? problem.course;
  const legendItems = STAGE_LEGENDS[problem.stageKind];

  const handlePresetChange = (index: number) => {
    setPresetIdx(index);
    setStepIdx(0);
    setPlaying(false);
  };

  const handleTogglePlay = () => {
    if (atEnd) {
      setStepIdx(0);
      setPlaying(true);
      if (soundOn) playWoodPop(0);
      return;
    }
    setPlaying((p) => !p);
  };

  const handleStep = (delta: number) => {
    setPlaying(false);
    setStepIdx((prev) => {
      const next = Math.max(0, Math.min(prev + delta, steps.length - 1));
      if (soundOn && next !== prev) playWoodPop(next);
      return next;
    });
  };

  return (
    <section className="workbench" id="workbench" aria-label="Interactive animation workbench">
      <header className="workbench-header">
        <div className="workbench-header__main">
          <div className="workbench-meta">
            <span className={`diff-badge diff-badge--${problem.difficulty}`}>
              {problem.difficulty}
            </span>
            <span className="course-chip">{courseLabel}</span>
            <span className="stage-tag">{problem.stageKind} stage</span>
            {(onPrevProblem || onNextProblem || onRandomProblem) && (
              <div className="workbench-nav" aria-label="Switch lesson">
                {onPrevProblem && (
                  <button
                    type="button"
                    className="nav-chip-btn"
                    onClick={onPrevProblem}
                    disabled={!hasPrev}
                    title="Previous animation"
                    aria-label="Previous animation"
                  >
                    ‹ Prev
                  </button>
                )}
                {positionLabel && <span className="nav-position">{positionLabel}</span>}
                {onNextProblem && (
                  <button
                    type="button"
                    className="nav-chip-btn"
                    onClick={onNextProblem}
                    disabled={!hasNext}
                    title="Next animation"
                    aria-label="Next animation"
                  >
                    Next ›
                  </button>
                )}
                {onRandomProblem && (
                  <button
                    type="button"
                    className="nav-chip-btn nav-chip-btn--accent"
                    onClick={onRandomProblem}
                    title="Jump to a random animation"
                  >
                    Random
                  </button>
                )}
              </div>
            )}
          </div>
          <h2 className="workbench-title">{problem.title}</h2>
          <p className="workbench-subtitle">{problem.hook}</p>
        </div>

        <div className="preset-group" role="group" aria-label="Input presets">
          <span className="preset-label">Try input:</span>
          {problem.presets.map((preset, idx) => (
            <button
              key={preset.id}
              type="button"
              id={`preset-${preset.id}`}
              className={`preset-btn ${idx === presetIdx ? 'preset-btn--active' : ''}`}
              aria-pressed={idx === presetIdx}
              onClick={() => handlePresetChange(idx)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </header>

      <div className="stage-viewport">
        {currentStep && <StageRenderer scene={currentStep.scene} />}
        <div className="stage-legend" aria-label="Color legend">
          {legendItems.map((item) => (
            <span key={item.label} className="legend-item">
              <span className={`legend-swatch legend-swatch--${item.swatch}`} aria-hidden="true" />
              {item.label}
            </span>
          ))}
        </div>
      </div>

      {currentStep && (
        <div className="narration-strip" aria-live="polite">
          <span className={`narration-badge ${atEnd ? 'narration-badge--done' : ''}`}>
            {atEnd ? 'Done · ' : 'Step '}
            {clampedStep + 1}/{steps.length}
          </span>
          <div className="narration-copy">
            <h3 className="narration-title">{currentStep.title}</h3>
            <p className="narration-body">{currentStep.caption}</p>
          </div>
        </div>
      )}

      <div className="player-deck">
        <div className="player-row">
          <div className="transport-group">
            <button
              type="button"
              id="btn-play-pause"
              className={`toy-btn ${playing ? 'toy-btn--pause' : 'toy-btn--play'}`}
              onClick={handleTogglePlay}
            >
              {playing ? 'Pause' : atEnd ? 'Replay' : 'Play'}
            </button>
            <button
              type="button"
              id="btn-step-back"
              className="toy-btn toy-btn--icon"
              onClick={() => handleStep(-1)}
              disabled={clampedStep === 0}
              aria-label="Previous step"
              title="Previous step (Left Arrow)"
            >
              ‹
            </button>
            <button
              type="button"
              id="btn-step-forward"
              className="toy-btn toy-btn--icon"
              onClick={() => handleStep(1)}
              disabled={atEnd}
              aria-label="Next step"
              title="Next step (Right Arrow)"
            >
              ›
            </button>
            <button
              type="button"
              id="btn-reset"
              className="toy-btn"
              onClick={() => {
                setPlaying(false);
                setStepIdx(0);
              }}
              title="Reset (R)"
            >
              Reset
            </button>
          </div>

          <div className="speed-group">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                className={`speed-btn ${speed === s ? 'speed-btn--active' : ''}`}
                aria-pressed={speed === s}
                onClick={() => setSpeed(s)}
                aria-label={`Set playback speed to ${s}x`}
              >
                {s}x
              </button>
            ))}
            <button
              type="button"
              id="btn-sound-toggle"
              className={`toy-btn ${soundOn ? 'toy-btn--sound-on' : ''}`}
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                if (next) playWoodPop(2);
              }}
              aria-pressed={soundOn}
              title="Toggle gentle woodblock sound"
            >
              {soundOn ? 'Sound On' : 'Sound Off'}
            </button>
          </div>
        </div>

        <div className="scrubber-wrap">
          <input
            type="range"
            id="step-scrubber"
            className="scrubber-input"
            style={{ '--scrubber-pct': `${progressPct}%` } as CSSProperties}
            min={0}
            max={Math.max(0, steps.length - 1)}
            value={clampedStep}
            aria-label="Animation step timeline"
            onChange={(e) => {
              setPlaying(false);
              setStepIdx(Number(e.target.value));
            }}
          />
          <span className="scrubber-count">
            {clampedStep + 1} / {steps.length}
          </span>
        </div>
      </div>

      <div className="reference-grid">
        <div className="ref-box">
          <h3>Step-by-Step Pseudocode</h3>
          <ol className="pseudocode-list">
            {problem.pseudocode.map((line, idx) => {
              const lineNum = idx + 1;
              const isActive = currentStep?.codeLine === lineNum;
              return (
                <li
                  key={lineNum}
                  className={`pseudocode-line ${isActive ? 'pseudocode-line--active' : ''}`}
                >
                  <span className="pseudocode-num">{lineNum}</span>
                  <span>{line}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="ref-box">
          <h3>Why the Trick Works</h3>
          <p className="intuition-text">{problem.intuition}</p>
          <div className="complexity-row">
            <div className="complexity-chip">
              <span>Time</span>
              <code>{problem.timeComplexity}</code>
            </div>
            <div className="complexity-chip">
              <span>Space</span>
              <code>{problem.spaceComplexity}</code>
            </div>
          </div>
          <p className="shortcut-hint">
            Keys: <kbd>Space</kbd> play/pause · <kbd>←</kbd> <kbd>→</kbd> step · <kbd>Home</kbd> /{' '}
            <kbd>End</kbd> jump · <kbd>R</kbd> reset · <kbd>/</kbd> search
          </p>
        </div>
      </div>
    </section>
  );
}
