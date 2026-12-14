import { describe, expect, it } from 'vitest';
import { LESSONS } from './lessons';

const JA = /[぀-ヿ一-鿿]/;

describe('Japanese text', () => {
  it('every lesson has its Japanese title, blurb, goal and recap', () => {
    for (const l of LESSONS) {
      expect(l.ja, l.id).toBeTruthy();
      for (const k of ['title', 'blurb', 'goal'] as const) expect(l.ja![k], `${l.id} ${k}`).toMatch(JA);
      expect(l.ja!.recap.length, l.id).toBe(l.recap.length);
    }
  });

  it('every step field written in English is also written in Japanese', () => {
    for (const l of LESSONS)
      l.steps.forEach((s, i) => {
        for (const k of ['say', 'where', 'source', 'good', 'hint'] as const)
          if (s[k]) expect(s.ja?.[k], `${l.id} step ${i + 1} ${k}`).toMatch(JA);
      });
  });

  it('the value to type appears in the Japanese instruction, so it is highlighted', () => {
    for (const l of LESSONS)
      l.steps.forEach((s, i) => {
        if ((s.kind === 'type' || s.kind === 'fill') && s.value) expect(s.ja!.say, `${l.id} step ${i + 1}`).toContain(s.value);
      });
  });

  it('Japanese text has no stray spaces between Japanese and Latin characters, and no half-width punctuation', () => {
    for (const l of LESSONS)
      l.steps.forEach((s, i) => {
        for (const v of Object.values(s.ja ?? {})) {
          expect(v, `${l.id} step ${i + 1}`).not.toMatch(/[぀-ヿ一-鿿] +[A-Za-z0-9Ø]|[A-Za-z0-9] +[぀-ヿ一-鿿]/);
          expect(v, `${l.id} step ${i + 1}`).not.toMatch(/[぀-ヿ一-鿿][,.]|[,.](?=[぀-ヿ一-鿿])/);
        }
      });
  });
});
