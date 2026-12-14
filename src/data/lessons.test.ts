import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LESSONS } from './lessons';
import { sameValue, wrongReason } from '../lib/check';
import { getLang, setLang } from '../i18n';

// Frame ranges checked by the accuracy review (state numbers of the recording).
const RANGES: Record<string, [number, number][]> = {
  open: [[1, 6]],
  material: [[5, 12]],
  turning: [[13, 21]],
  'profile-1': [[21, 30]],
  'profile-2': [[31, 40]],
  'profile-3': [[41, 49]],
  'profile-4': [[46, 55]],
  simulate: [[55, 63]],
  'side-holes': [[72, 105]],
  undo: [[64, 72]],
  'face-holes': [[105, 165], [73, 73]],
  transfer: [[165, 193]],
  'back-side': [[193, 229]],
  balance: [[229, 241]],
};
const TIMES = ['07:00', '02:43', '03:08', '00:23', '03:15', '01:35', '16:29', '13:46'];
const allText = (s: { say: string; where?: string; good?: string; source?: string; hint?: string }) =>
  [s.say, s.where, s.good, s.source, s.hint].filter(Boolean).join(' ');

describe('lessons', () => {
  it('have unique ids and steps', () => {
    const ids = LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const l of LESSONS) expect(l.steps.length).toBeGreaterThan(0);
  });

  for (const l of LESSONS) {
    describe(l.id, () => {
      it('uses frames that exist and belong to the lesson', () => {
        for (const s of l.steps) {
          if (l.card) {
            expect(s.kind).toBe('read');
            continue;
          }
          const ok = (RANGES[l.id] ?? []).some(([a, b]) => s.frame >= a && s.frame <= b);
          expect(ok, `${l.id}: frame ${s.frame} outside its range`).toBe(true);
          expect(existsSync(`public/frames/f${String(s.frame).padStart(3, '0')}.webp`)).toBe(true);
        }
        if (!l.card) expect(existsSync(`public/frames/f${String(l.partFrame).padStart(3, '0')}.webp`)).toBe(true);
      });

      it('puts every box inside the 1280 x 1024 frame', () => {
        for (const s of l.steps) {
          for (const b of [s.box, s.to]) {
            if (!b) continue;
            const [x, y, w, h] = b;
            expect(x >= 0 && y >= 0 && w > 8 && h > 8 && x + w <= 1280 && y + h <= 1024, `${l.id} f${s.frame} box ${b}`).toBe(true);
          }
          if (['click', 'type', 'fill', 'look', 'drag'].includes(s.kind)) expect(s.box, `${l.id} f${s.frame}`).toBeTruthy();
          if (s.kind === 'drag') expect(s.to).toBeTruthy();
          if (s.kind === 'type' || s.kind === 'fill') expect(s.value, `${l.id} f${s.frame}`).toBeTruthy();
        }
      });

      it('writes plain, short instructions', () => {
        for (const s of l.steps) {
          expect(s.say).toMatch(/^[A-Z0-9"←→↑↖▶]/);
          expect(s.say.trim()).toMatch(/[.!]$/);
          expect(s.say.split(/\s+/).length, s.say).toBeLessThanOrEqual(16);
        }
      });

      it('never contradicts the screens', () => {
        for (const s of l.steps) {
          const t = allText(s);
          expect(/\btick (Rough|Finish|Face turning|Drill)\b/i.test(t), t).toBe(false);
          expect(/type (the )?wait/i.test(t), t).toBe(false);
          for (const m of t.matchAll(/cycle time/gi)) expect(t.slice(Math.max(0, (m.index ?? 0) - 8), m.index).toLowerCase()).toContain('not the');
          for (const m of t.matchAll(/\b\d\d:\d\d\b/g)) expect(TIMES, t).toContain(m[0]);
        }
      });
    });
  }
});

describe('typed values', () => {
  it('accepts equal numbers in any format', () => {
    expect(sameValue('45', '45')).toBe(true);
    expect(sameValue('45.0', '45')).toBe(true);
    expect(sameValue('45,00', '45')).toBe(true);
    expect(sameValue(' -30 ', '-30')).toBe(true);
    expect(sameValue('60.', '60')).toBe(true);
    expect(sameValue('-30.', '-30')).toBe(true);
    expect(sameValue('+90', '90')).toBe(true);
    expect(sameValue('30', '-30')).toBe(false);
    expect(sameValue('o0001', 'O0001')).toBe(true);
    expect(sameValue('', '45')).toBe(false);
  });
  it('opens in Japanese by default', () => {
    expect(getLang()).toBe('ja');
    expect(wrongReason('30', '-30', 'z')).toMatch(/マイナス/);
    expect(wrongReason('15', '30', 'xd')).toMatch(/直径値/);
    expect(wrongReason('60', '30', 'xr')).toMatch(/半径値/);
  });
  it('explains common mistakes', () => {
    setLang('en');
    expect(wrongReason('30', '-30', 'z')).toMatch(/negative/);
    expect(wrongReason('15', '30', 'xd')).toMatch(/diameter/);
    expect(wrongReason('60', '30', 'xr')).toMatch(/radius/);
    expect(wrongReason('7', '30', 'xd')).toBeNull();
    // no field kind, no guess: an angle of 30 for 60 is not a radius mistake
    expect(wrongReason('30', '60')).toBeNull();
    expect(wrongReason('10', '-10')).toBeNull();
    setLang('ja');
  });
});
