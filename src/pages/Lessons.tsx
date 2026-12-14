import LessonList from '../components/LessonList';
import { t } from '../i18n';

export default function Lessons() {
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-head">
        <h1>{t('Lessons', 'レッスン')}</h1>
        <p className="lead">{t('Go in order to program one whole part, or pick the skill you need. Every lesson works on its own.', '順に進めて製品全体のプログラムを作ることも、必要な操作だけを選ぶこともできます。どのレッスンも単独で学べます。')}</p>
      </div>
      <LessonList />
    </div>
  );
}
