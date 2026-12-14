import LessonList from '../components/LessonList';

export default function Lessons() {
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-head">
        <h1>Lessons</h1>
        <p className="lead">Go in order to program one whole part, or pick the skill you need. Every lesson works on its own.</p>
      </div>
      <LessonList />
    </div>
  );
}
