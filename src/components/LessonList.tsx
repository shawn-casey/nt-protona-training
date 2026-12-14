import { Link } from 'react-router-dom';
import { LESSONS } from '../data/lessons';
import { PART_BLURBS, PART_NAMES } from '../data/parts';
import { allProgress } from '../lib/progress';

function Check() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="lr-check">
      <path d="M3.5 9.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />
    </svg>
  );
}

export default function LessonList() {
  const prog = allProgress();
  const nextId = LESSONS.find((l) => !prog[l.id]?.done)?.id;
  return (
    <div className="parts">
      {([1, 2, 3] as const).map((p) => {
        const lessons = LESSONS.filter((l) => l.part === p);
        const done = lessons.filter((l) => prog[l.id]?.done).length;
        return (
          <section key={p} className="part" aria-labelledby={`part-${p}`}>
            <div className="part-head">
              <div>
                <h3 id={`part-${p}`}>{PART_NAMES[p]}</h3>
                <p>{PART_BLURBS[p]}</p>
              </div>
              {done > 0 && (
                <p className="part-progress">
                  {done} of {lessons.length} done
                </p>
              )}
            </div>
            <ol className="lesson-list">
              {lessons.map((l) => {
                const st = prog[l.id];
                const isNext = l.id === nextId;
                return (
                  <li key={l.id} className={`lesson-row${isNext ? ' is-next' : ''}${st?.done ? ' is-done' : ''}`}>
                    <Link to={`/lesson/${l.id}`}>
                      <span className={`lr-num${l.card ? ' is-word' : ''}`}>{l.num}</span>
                      <span className="lr-text">
                        <span className="lr-title">{l.title}</span>
                        <span className="lr-blurb">{l.blurb}</span>
                      </span>
                      <span className="lr-meta">
                        {st?.done ? (
                          <>
                            <Check />
                            <span className="visually-hidden">Done</span>
                          </>
                        ) : isNext ? (
                          <span className="lr-next">{st && st.step > 0 ? `Continue at step ${st.step + 1} of ${l.steps.length}` : `Up next, ${l.steps.length} steps`}</span>
                        ) : st && st.step > 0 ? (
                          <span>Step {st.step + 1} of {l.steps.length}</span>
                        ) : (
                          <span>{l.steps.length} steps</span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
