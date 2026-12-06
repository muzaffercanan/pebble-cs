import { useMemo, useState } from 'react';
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

export function App() {
  const [selectedCourse, setSelectedCourse] = useState<CourseId | 'all'>('all');
  const [selectedDiff, setSelectedDiff] = useState<Difficulty | 'all'>('all');
  const [activeSlug, setActiveSlug] = useState<string>(PROBLEMS[0]?.slug ?? '');

  const filteredProblems = useMemo(() => {
    return PROBLEMS.filter((p) => {
      if (selectedCourse !== 'all' && p.course !== selectedCourse) return false;
      if (selectedDiff !== 'all' && p.difficulty !== selectedDiff) return false;
      return true;
    });
  }, [selectedCourse, selectedDiff]);

  const activeProblem =
    filteredProblems.find((p) => p.slug === activeSlug) ??
    filteredProblems[0] ??
    PROBLEMS[0];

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
            setSelectedCourse('all');
            setSelectedDiff('all');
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
          {(['all', 'easy', 'medium', 'hard'] as const).map((diff) => (
            <button
              key={diff}
              type="button"
              id={`filter-diff-${diff}`}
              className={`toy-pill ${diff !== 'all' ? `toy-pill--${diff}` : ''}`}
              aria-pressed={selectedDiff === diff}
              onClick={() => setSelectedDiff(diff)}
            >
              {diff === 'all' ? 'All Levels' : diff.charAt(0).toUpperCase() + diff.slice(1)}
            </button>
          ))}
        </div>
      </nav>

      <main className="workshop-grid">
        <aside className="problem-shelf" aria-label="Animation shelf">
          <div className="shelf-heading">
            <span>On the Shelf</span>
            <span>{filteredProblems.length} playable</span>
          </div>

          {filteredProblems.length > 0 ? (
            filteredProblems.map((problem) => {
              const isSelected = problem.slug === activeProblem.slug;
              return (
                <button
                  key={problem.slug}
                  type="button"
                  id={`card-${problem.slug}`}
                  className={`problem-card ${isSelected ? 'problem-card--active' : ''}`}
                  onClick={() => setActiveSlug(problem.slug)}
                >
                  <div className="problem-card__top">
                    <span className={`diff-badge diff-badge--${problem.difficulty}`}>
                      {problem.difficulty}
                    </span>
                    <span className="stage-tag">{problem.stageKind}</span>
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
                More topics from the queue land every day. Reset filters to play what is on the
                shelf today.
              </p>
            </div>
          )}

          <div className="shelf-upcoming">
            <h3>Up Next in the Daily Queue</h3>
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
          </div>
        </aside>

        {activeProblem && <PlayerDeck problem={activeProblem} />}
      </main>
    </div>
  );
}
