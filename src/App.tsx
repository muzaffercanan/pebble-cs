import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import curriculumData from '../curriculum.json';
import { PlayerDeck } from './components/PlayerDeck';
import { COURSES, type CourseId, type Difficulty } from './engine/types';
import { PROBLEMS } from './problems';

interface CurriculumEntry {
  slug: string;
  title: string;
  course: CourseId;
  difficulty: Difficulty;
  stageKind: string;
  status: 'done' | 'queued';
}

const curriculum = curriculumData.items as CurriculumEntry[];
const COMPLETED_STORAGE_KEY = 'pebblecs-completed-v1';

function readInitialSlug(): string {
  if (typeof window !== 'undefined') {
    const hashSlug = window.location.hash.replace(/^#/, '');
    if (hashSlug && PROBLEMS.some((p) => p.slug === hashSlug)) {
      return hashSlug;
    }
  }
  return PROBLEMS[0]?.slug ?? '';
}

function readCompletedSlugs(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(COMPLETED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    }
  } catch {
    // Ignore storage read failures
  }
  return new Set();
}

export function App() {
  const [selectedCourse, setSelectedCourse] = useState<CourseId | 'all'>('all');
  const [selectedDiff, setSelectedDiff] = useState<Difficulty | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSlug, setActiveSlug] = useState<string>(readInitialSlug);
  const [completedSlugs, setCompletedSlugs] = useState<Set<string>>(readCompletedSlugs);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesSearch = useCallback(
    (p: (typeof PROBLEMS)[number]) => {
      if (!normalizedQuery) return true;
      return (
        p.title.toLowerCase().includes(normalizedQuery) ||
        p.hook.toLowerCase().includes(normalizedQuery) ||
        p.slug.toLowerCase().includes(normalizedQuery) ||
        p.stageKind.toLowerCase().includes(normalizedQuery) ||
        p.course.toLowerCase().includes(normalizedQuery)
      );
    },
    [normalizedQuery],
  );

  const courseAndSearchProblems = useMemo(() => {
    return PROBLEMS.filter((p) => {
      if (selectedCourse !== 'all' && p.course !== selectedCourse) return false;
      return matchesSearch(p);
    });
  }, [selectedCourse, matchesSearch]);

  const filteredProblems = useMemo(() => {
    return courseAndSearchProblems.filter((p) => {
      if (selectedDiff !== 'all' && p.difficulty !== selectedDiff) return false;
      return true;
    });
  }, [courseAndSearchProblems, selectedDiff]);

  const activeProblem =
    filteredProblems.find((p) => p.slug === activeSlug) ??
    filteredProblems[0] ??
    PROBLEMS[0];

  const activeIndexInList = filteredProblems.findIndex((p) => p.slug === activeProblem?.slug);

  const selectProblem = useCallback((slug: string, scrollOnCompact = false) => {
    setActiveSlug(slug);
    if (typeof window !== 'undefined') {
      if (window.location.hash !== `#${slug}`) {
        window.history.replaceState(null, '', `#${slug}`);
      }
      if (scrollOnCompact && window.innerWidth <= 980) {
        const workbenchEl = document.getElementById('workbench');
        workbenchEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, []);

  // Sync when user navigates browser hash
  useEffect(() => {
    const onHashChange = () => {
      const hashSlug = window.location.hash.replace(/^#/, '');
      if (hashSlug && PROBLEMS.some((p) => p.slug === hashSlug)) {
        setActiveSlug(hashSlug);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // '/' keyboard shortcut focuses the search input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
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
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleComplete = useCallback((slug: string) => {
    setCompletedSlugs((prev) => {
      if (prev.has(slug)) return prev;
      const next = new Set(prev);
      next.add(slug);
      try {
        window.localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // Ignore storage write failures
      }
      return next;
    });
  }, []);

  const handlePrevProblem = useCallback(() => {
    if (activeIndexInList > 0) {
      selectProblem(filteredProblems[activeIndexInList - 1].slug);
    }
  }, [activeIndexInList, filteredProblems, selectProblem]);

  const handleNextProblem = useCallback(() => {
    if (activeIndexInList >= 0 && activeIndexInList < filteredProblems.length - 1) {
      selectProblem(filteredProblems[activeIndexInList + 1].slug);
    }
  }, [activeIndexInList, filteredProblems, selectProblem]);

  const handleRandomProblem = useCallback(() => {
    const pool = filteredProblems.length > 1 ? filteredProblems : PROBLEMS;
    const candidates = pool.filter((p) => p.slug !== activeProblem?.slug);
    if (candidates.length === 0) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    selectProblem(pick.slug);
  }, [filteredProblems, activeProblem, selectProblem]);

  const resetFilters = () => {
    setSelectedCourse('all');
    setSelectedDiff('all');
    setSearchQuery('');
  };

  const queuedNext = useMemo(
    () => curriculum.filter((item) => item.status === 'queued').slice(0, 6),
    [],
  );

  const doneCount = PROBLEMS.length;
  const totalCount = curriculum.length;

  return (
    <div className="workshop-shell">
      <header className="workshop-header">
        <a
          href="#top"
          className="brand-lockup"
          onClick={(e) => {
            e.preventDefault();
            resetFilters();
          }}
        >
          <div className="brand-mark" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <rect
                x="3"
                y="13"
                width="10"
                height="10"
                rx="3"
                fill="#B8EBD0"
                stroke="#231F20"
                strokeWidth="2"
              />
              <rect
                x="15"
                y="13"
                width="10"
                height="10"
                rx="3"
                fill="#FFD6BA"
                stroke="#231F20"
                strokeWidth="2"
              />
              <circle
                cx="14"
                cy="8"
                r="5"
                fill="#BEE3F8"
                stroke="#231F20"
                strokeWidth="2"
              />
            </svg>
          </div>
          <div>
            <p className="brand-title">PebbleCS</p>
            <p className="brand-tagline">Handcrafted interactive animations for CS classes</p>
          </div>
        </a>

        <div className="header-stats">
          <div className="stamp-pill stamp-pill--mint">
            <span>Built</span>
            <strong>
              {doneCount} / {totalCount}
            </strong>
          </div>
          {completedSlugs.size > 0 && (
            <div className="stamp-pill stamp-pill--sky">
              <span>Explored</span>
              <strong>
                {completedSlugs.size} / {doneCount}
              </strong>
            </div>
          )}
          <div className="stamp-pill stamp-pill--peach">
            <span>Daily rhythm</span>
            <strong>1 Easy · 1 Med · 1 Hard</strong>
          </div>
        </div>
      </header>

      <section className="hero-intro">
        <div>
          <h1>Push blocks around until the algorithm clicks.</h1>
          <p>
            A growing toybox of visual computer science lessons — algorithms, greedy proofs,
            graphs, operating systems, networks, and databases you can step through at your own
            pace.
          </p>
        </div>
      </section>

      <nav className="shelf-controls" aria-label="Filter animations">
        <div className="filter-row" role="group" aria-label="Filter by CS course">
          <button
            type="button"
            id="filter-course-all"
            className="toy-pill"
            aria-pressed={selectedCourse === 'all'}
            onClick={() => setSelectedCourse('all')}
          >
            All Courses <span className="pill-count">{PROBLEMS.length}</span>
          </button>
          {COURSES.map((course) => {
            const count = PROBLEMS.filter((p) => p.course === course.id).length;
            if (count === 0) return null;
            return (
              <button
                key={course.id}
                type="button"
                id={`filter-course-${course.id}`}
                className="toy-pill"
                aria-pressed={selectedCourse === course.id}
                onClick={() => setSelectedCourse(course.id)}
              >
                {course.shortLabel} <span className="pill-count">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="filter-row" role="group" aria-label="Filter by difficulty">
          {(['all', 'easy', 'medium', 'hard'] as const).map((diff) => {
            const diffCount =
              diff === 'all'
                ? courseAndSearchProblems.length
                : courseAndSearchProblems.filter((p) => p.difficulty === diff).length;
            return (
              <button
                key={diff}
                type="button"
                id={`filter-diff-${diff}`}
                className={`toy-pill ${diff !== 'all' ? `toy-pill--${diff}` : ''}`}
                aria-pressed={selectedDiff === diff}
                onClick={() => setSelectedDiff(diff)}
              >
                {diff === 'all' ? 'All Levels' : diff.charAt(0).toUpperCase() + diff.slice(1)}{' '}
                <span className="pill-count">{diffCount}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <main className="workshop-grid">
        <aside className="problem-shelf" aria-label="Animation shelf">
          <div className="shelf-top">
            <div className="shelf-heading">
              <span>On the Shelf</span>
              <span>{filteredProblems.length} playable</span>
            </div>
            <div className="shelf-search">
              <input
                ref={searchInputRef}
                type="search"
                id="shelf-search-input"
                className="shelf-search__input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSearchQuery('');
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Search algorithms… (/)"
                aria-label="Search animations"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="shelf-search__clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          <div className="shelf-list">
            {filteredProblems.length > 0 ? (
              filteredProblems.map((problem) => {
                const isSelected = problem.slug === activeProblem.slug;
                const isDone = completedSlugs.has(problem.slug);
                return (
                  <button
                    key={problem.slug}
                    type="button"
                    id={`card-${problem.slug}`}
                    className={`problem-card ${isSelected ? 'problem-card--active' : ''}`}
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => selectProblem(problem.slug, true)}
                  >
                    <div className="problem-card__top">
                      <span className={`diff-badge diff-badge--${problem.difficulty}`}>
                        {problem.difficulty}
                      </span>
                      <div className="problem-card__tags">
                        {isDone && (
                          <span className="done-stamp" title="Stepped through to the end">
                            ✓
                          </span>
                        )}
                        <span className="stage-tag">{problem.stageKind}</span>
                      </div>
                    </div>
                    <h3 className="problem-card__title">{problem.title}</h3>
                    <p className="problem-card__hook">{problem.hook}</p>
                  </button>
                );
              })
            ) : (
              <div className="shelf-upcoming">
                <h3>Nothing in this filter yet</h3>
                <p className="problem-card__hook">
                  Try another search term or reset filters to see all {PROBLEMS.length} animations
                  on the shelf.
                </p>
                <button
                  type="button"
                  className="preset-btn shelf-reset-btn"
                  onClick={resetFilters}
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>

          <details className="shelf-upcoming shelf-upcoming--collapsible">
            <summary className="shelf-upcoming__summary">
              <span>Up Next in the Daily Queue</span>
              <span className="stage-tag">{queuedNext.length}</span>
            </summary>
            <ul className="upcoming-list">
              {queuedNext.map((item) => (
                <li key={item.slug} className="upcoming-item">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span className={`upcoming-dot upcoming-dot--${item.difficulty}`} />
                    {item.title}
                  </span>
                  <span className="stage-tag">{item.difficulty}</span>
                </li>
              ))}
            </ul>
          </details>
        </aside>

        {activeProblem && (
          <PlayerDeck
            problem={activeProblem}
            positionLabel={
              activeIndexInList >= 0
                ? `${activeIndexInList + 1} / ${filteredProblems.length}`
                : undefined
            }
            hasPrev={activeIndexInList > 0}
            hasNext={activeIndexInList >= 0 && activeIndexInList < filteredProblems.length - 1}
            onPrevProblem={handlePrevProblem}
            onNextProblem={handleNextProblem}
            onRandomProblem={handleRandomProblem}
            onComplete={handleComplete}
          />
        )}
      </main>
    </div>
  );
}
