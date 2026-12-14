import { Link } from 'react-router-dom';
import { LESSONS } from '../data/lessons';
import LessonList from '../components/LessonList';
import { allProgress, lastLesson } from '../lib/progress';

const frame = (n: number) => `${import.meta.env.BASE_URL}frames/f${String(n).padStart(3, '0')}.webp`;

export default function Home() {
  const prog = allProgress();
  const lastId = lastLesson();
  const last = LESSONS.find((l) => l.id === lastId);
  const resume = last && !prog[last.id]?.done ? last : LESSONS.find((l) => !prog[l.id]?.done);
  const started = Object.keys(prog).length > 0;
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <h1>Learn Protona on real screens</h1>
            <p className="lead">
              Make your first part in short click-through lessons, or go straight to the skill you need. Every step is a real Protona screen: click where the green box shows and type the numbers from the drawing.
            </p>
            <div className="btn-row">
              {started && resume ? (
                <Link to={`/lesson/${resume.id}`} className="btn btn-primary">
                  Pick up where you left off
                </Link>
              ) : (
                <Link to={`/lesson/${LESSONS[0].id}`} className="btn btn-primary">
                  Start lesson 1
                </Link>
              )}
              <Link to="/lessons" className="btn btn-outline-light">
                See all lessons
              </Link>
            </div>
            {started && resume && (
              <p className="hero-resume">
                Next up: {resume.num === 'Card' ? '' : `${resume.num}. `}
                {resume.title}
              </p>
            )}
          </div>
          <figure className="hero-shot">
            <img src={frame(165)} alt="Protona showing the finished sample part in 3D" width={1280} height={1024} />
            <figcaption>The part you will program: turned, drilled from the side and the face, and turned on the back.</figcaption>
          </figure>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>How it works</h2>
            <p>No video and no reading up front. You do each step yourself, on the same screens you will see on the machine.</p>
          </div>
          <div className="how">
            <div className="card how-item">
              <span className="n">01</span>
              <h3>Click the green box</h3>
              <p>The rest of the screen dims, so the next button is easy to find. Click it to move on.</p>
            </div>
            <div className="card how-item">
              <span className="n">02</span>
              <h3>Type the numbers</h3>
              <p>Where a value comes from the drawing, you type it. Everything else fills in with a click.</p>
            </div>
            <div className="card how-item">
              <span className="n">03</span>
              <h3>Stuck? Show me</h3>
              <p>Show me does the step for you. Every lesson is open, so you can also jump to the one you need.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <h2>Lessons</h2>
            <p>New to Protona? Go in order and finish with the whole part programmed. Already use it? Pick any lesson.</p>
          </div>
          <LessonList />
        </div>
      </section>
    </>
  );
}
