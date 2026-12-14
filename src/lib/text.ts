// Lesson and step text in the current language. English is the source; Japanese comes from
// scripts/lessons_ja.py, merged in by the build.
import { isJa } from '../i18n';
import type { Lesson, Step } from '../data/types';

type LessonKey = 'title' | 'blurb' | 'goal';
type StepKey = 'say' | 'where' | 'source' | 'good' | 'hint';

export const lt = (l: Lesson, k: LessonKey): string => (isJa() && l.ja?.[k]) || l[k];
export const lrecap = (l: Lesson): string[] => (isJa() && l.ja?.recap) || l.recap;
export function stx(s: Step, k: StepKey): string | undefined {
  return (isJa() && s.ja?.[k]) || s[k];
}
/** "Lesson 4a" / "レッスン4a"; the drawing card is just "Card" / "カード". */
export const lessonLabel = (l: Lesson): string => (l.num === 'Card' ? (isJa() ? 'カード' : 'Card') : isJa() ? `レッスン${l.num}` : `Lesson ${l.num}`);
