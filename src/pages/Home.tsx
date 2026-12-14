import { Link } from 'react-router-dom';
import { LESSONS } from '../data/lessons';
import LessonList from '../components/LessonList';
import StillStep from '../components/StillStep';
import { allProgress } from '../lib/progress';
import { t } from '../i18n';
import { lessonLabel } from '../lib/text';

const demo = LESSONS.find((l) => l.id === 'profile-1')?.steps.find((s) => s.kind === 'type');

export default function Home() {
  const prog = allProgress();
  const done = LESSONS.filter((l) => prog[l.id]?.done).length;
  const started = Object.keys(prog).length > 0;
  const nextUp = LESSONS.find((l) => !prog[l.id]?.done);
  const nextName = nextUp ? lessonLabel(nextUp) : '';

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1>{t('Learn Protona on real screens', '実際の画面でProtonaを学ぶ')}</h1>
            <p className="lead">
              {t(
                'Short lessons take you through one real part, from the first turned profile to balancing both turrets. Already use Protona? Pick the skill you need.',
                '短いレッスンで、1つの製品を最初の旋削形状から上下タレットの振り分けまで仕上げます。Protonaをお使いの方は、必要な操作だけを選んで学べます。',
              )}
            </p>
            <div className="hero-actions">
              {nextUp ? (
                <Link to={`/lesson/${nextUp.id}`} className="btn btn-primary btn-lg">
                  {started ? t(`Continue with ${nextName}`, `${nextName}から続ける`) : t('Start lesson 1', 'レッスン1を始める')}
                </Link>
              ) : (
                <Link to="/lessons" className="btn btn-primary btn-lg">
                  {t('Review a lesson', 'レッスンを復習する')}
                </Link>
              )}
              <Link to="/lessons" className="hero-link">
                {t('See all lessons', 'レッスン一覧を見る')}
              </Link>
            </div>
            {started && (
              <p className="hero-progress">
                {done === LESSONS.length ? t('You have finished every lesson.', 'すべてのレッスンを完了しました。') : t(`${done} of ${LESSONS.length} lessons finished.`, `${LESSONS.length}レッスン中${done}レッスンを完了しました。`)}
              </p>
            )}
          </div>
          {demo && (
            <figure className="hero-still">
              <Link to="/lesson/profile-1" aria-label={t('Try this step: lesson 4a', 'このステップを試す：レッスン4a')}>
                <StillStep step={demo} typed={demo.value} cw={600} ch={340} dy={70} />
              </Link>
              <figcaption>
                {t(
                  'Each step is a real Protona screen. Click where the green box is, type the numbers from the drawing, and skip anything you already know.',
                  '各ステップは実際のProtonaの画面です。緑の枠をクリックし、図面の数値を入力します。わかっている操作はスキップできます。',
                )}
              </figcaption>
            </figure>
          )}
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="list-title">{t('Lessons', 'レッスン')}</h2>
          <p className="list-intro">{t('Go in order to program the whole part. Every lesson also works on its own.', '順に進めると製品全体のプログラムができます。どのレッスンも単独で学べます。')}</p>
          <LessonList />
        </div>
      </section>
    </>
  );
}
