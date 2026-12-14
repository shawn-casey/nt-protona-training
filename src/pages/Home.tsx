import { Link } from 'react-router-dom';
import { LESSONS } from '../data/lessons';
import LessonList from '../components/LessonList';
import StillStep from '../components/StillStep';
import { allProgress } from '../lib/progress';

const demo = LESSONS.find((l) => l.id === 'profile-1')?.steps.find((s) => s.kind === 'type');

export default function Home() {
  const prog = allProgress();
  const done = LESSONS.filter((l) => prog[l.id]?.done).length;
  const started = Object.keys(prog).length > 0;
  const nextUp = LESSONS.find((l) => !prog[l.id]?.done);
  const nextName = nextUp ? (nextUp.num === 'Card' ? nextUp.title : `Lesson ${nextUp.num}`) : '';

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1>Learn Protona on real screens</h1>
            <p className="lead">
              Short lessons take you through one real part, from the first turned profile to balancing both turrets. Already use Protona? Pick the skill you need.
            </p>
            <div className="hero-actions">
              {nextUp ? (
                <Link to={`/lesson/${nextUp.id}`} className="btn btn-primary btn-lg">
                  {started ? `Continue with ${nextName}` : 'Start lesson 1'}
                </Link>
              ) : (
                <Link to="/lessons" className="btn btn-primary btn-lg">
                  Review a lesson
                </Link>
              )}
              <Link to="/lessons" className="hero-link">
                See all lessons
              </Link>
            </div>
            {started && (
              <p className="hero-progress">
                {done === LESSONS.length ? 'You have finished every lesson.' : `${done} of ${LESSONS.length} lessons finished.`}
              </p>
            )}
          </div>
          {demo && (
            <figure className="hero-still">
              <Link to="/lesson/profile-1" aria-label="Try this step: lesson 4a">
                <StillStep step={demo} typed={demo.value} cw={600} ch={340} dy={70} />
              </Link>
              <figcaption>
                Each step is a real Protona screen. Click where the green box is, type the numbers from the drawing, and skip anything you already know.
              </figcaption>
            </figure>
          )}
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="list-title">Lessons</h2>
          <p className="list-intro">Go in order to program the whole part. Every lesson also works on its own.</p>
          <LessonList />
        </div>
      </section>
    </>
  );
}
