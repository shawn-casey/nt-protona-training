/** Progress lives in this browser only: which step each lesson is on, and which lessons are done. */
export interface LessonProgress {
  step: number;
  done: boolean;
}
type Store = Record<string, LessonProgress>;
const KEY = 'protona-training.progress';
const LAST = 'protona-training.last';

function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') as Store;
  } catch {
    return {};
  }
}
function write(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage blocked: progress just isn't kept */
  }
}
export function getProgress(id: string): LessonProgress | undefined {
  return read()[id];
}
export function allProgress(): Store {
  return read();
}
export function saveStep(id: string, step: number) {
  const s = read();
  s[id] = { step, done: s[id]?.done ?? false };
  write(s);
  try {
    localStorage.setItem(LAST, id);
  } catch {
    /* ignore */
  }
}
export function markDone(id: string) {
  const s = read();
  s[id] = { step: 0, done: true };
  write(s);
}
export function lastLesson(): string | null {
  try {
    return localStorage.getItem(LAST);
  } catch {
    return null;
  }
}
