/** Compare a typed value with the expected one: 45 = 45.0 = 45,0; letters ignore case, and O / 0 are the same in names. */
export function sameValue(typed: string, expected: string): boolean {
  const t = typed.trim().replace(/\s+/g, '');
  const e = expected.trim();
  if (!t) return false;
  const num = (s: string) => (/^[-+]?(\d+([.,]\d*)?|[.,]\d+)$/.test(s) ? Number(s.replace(',', '.')) : NaN);
  const tn = num(t), en = num(e);
  if (!Number.isNaN(en)) return !Number.isNaN(tn) && Math.abs(tn - en) < 1e-9;
  const norm = (s: string) => s.toUpperCase().replace(/O/g, '0');
  return norm(t) === norm(e);
}

import { t as tx } from '../i18n';

/** What a number field holds, so a hint only explains mistakes that field can have. */
export type FieldKind = 'xd' | 'xr' | 'z';

/** A short reason for a wrong number, when one can be guessed for this kind of field. */
export function wrongReason(typed: string, expected: string, field?: FieldKind): string | null {
  const t = Number(typed.trim().replace(',', '.').replace(/[.,]$/, ''));
  const e = Number(expected);
  if (Number.isNaN(t) || Number.isNaN(e)) return null;
  if (field === 'z' && e < 0 && Math.abs(t + e) < 1e-9) return tx('Toward the chuck, Z is negative. Add the minus sign.', 'チャック側はZがマイナスです。マイナス記号を付けます。');
  if (field === 'xd' && e > 0 && Math.abs(t * 2 - e) < 1e-9) return tx('This field wants the diameter, not the radius.', 'この欄は半径値ではなく直径値で入力します。');
  if (field === 'xr' && e > 0 && Math.abs(t - e * 2) < 1e-9) return tx('This field wants the radius: half the diameter.', 'この欄は半径値（直径の半分）で入力します。');
  return null;
}
