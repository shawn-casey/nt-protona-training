import { Link } from 'react-router-dom';
import { LESSONS } from '../data/lessons';
import { PART_BLURBS, PART_NAMES } from '../data/parts';
import { allProgress } from '../lib/progress';

export default function LessonList() {
  const prog = allProgress();
  return (
    <div className="parts">
      {([1, 2, 3] as const).map((p) => (
        <section key={p} aria-labelledby={`part-${p}`}>
          <div className="part-head">
            <h3 id={`part-${p}`}>{PART_NAMES[p]}</h3>
            <p>{PART_BLURBS[p]}</p>
          </div>
          <ol className="lesson-list">
            {LESSONS.filter((l) => l.part === p).map((l) => {
              const st = prog[l.id];
              return (
                <li key={l.id} className={`lesson-row${l.card ? ' is-card' : ''}`}>
                  <Link to={`/lesson/${l.id}`}>
                    <span className="lr-num">{l.num}</span>
                    <span>
                      <span className="lr-title">{l.title}</span>
                      <span className="lr-blurb" style={{ display: 'block' }}>{l.blurb}</span>
                    </span>
                    <span className="lr-meta">
                      {st?.done ? <span className="lr-done">Done</span> : st && st.step > 0 ? <span>Step {st.step + 1} of {l.steps.length}</span> : null}
                      <span>{l.steps.length} steps</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
