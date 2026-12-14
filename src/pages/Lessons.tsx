import LessonList from '../components/LessonList';

export default function Lessons() {
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-head">
        <h1>Lessons</h1>
        <p className="lead">Ten lessons build one part from start to finish, plus a short one on fixing mistakes. Every lesson also works on its own.</p>
      </div>
      <LessonList />
    </div>
  );
}
