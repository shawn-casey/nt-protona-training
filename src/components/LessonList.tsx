import { Link } from 'react-router-dom';
import { LESSONS } from '../data/lessons';
import { PART_BLURBS, PART_NAMES } from '../data/parts';
import { allProgress } from '../lib/progress';
import { t, tr } from '../i18n';
import { lt } from '../lib/text';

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
                <h3 id={`part-${p}`}>{tr(PART_NAMES[p])}</h3>
                <p>{tr(PART_BLURBS[p])}</p>
              </div>
              {done > 0 && (
                <p className="part-progress">
                  {t(`${done} of ${lessons.length} done`, `${lessons.length}レッスン中${done}完了`)}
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
                      <span className={`lr-num${l.card ? ' is-word' : ''}`}>{l.card ? t('Card', 'カード') : l.num}</span>
                      <span className="lr-text">
                        <span className="lr-title">{lt(l, 'title')}</span>
                        <span className="lr-blurb">{lt(l, 'blurb')}</span>
                      </span>
                      <span className="lr-meta">
                        {st?.done ? (
                          <>
                            <Check />
                            <span className="visually-hidden">{t('Done', '完了')}</span>
                          </>
                        ) : isNext ? (
                          <span className="lr-next">{st && st.step > 0 ? t(`Continue at step ${st.step + 1} of ${l.steps.length}`, `ステップ${st.step + 1}／${l.steps.length}から再開`) : t(`Up next, ${l.steps.length} steps`, `次はこちら（${l.steps.length}ステップ）`)}</span>
                        ) : st && st.step > 0 ? (
                          <span>{t(`Step ${st.step + 1} of ${l.steps.length}`, `ステップ${st.step + 1}／${l.steps.length}`)}</span>
                        ) : (
                          <span>{t(`${l.steps.length} steps`, `${l.steps.length}ステップ`)}</span>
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
