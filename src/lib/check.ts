/** Compare a typed value with the expected one: 45 = 45.0 = 45,0; letters ignore case, and O / 0 are the same in names. */
export function sameValue(typed: string, expected: string): boolean {
  const t = typed.trim().replace(/\s+/g, '');
  const e = expected.trim();
  if (!t) return false;
  const num = (s: string) => (/^[-+]?\d*[.,]?\d+$/.test(s) ? Number(s.replace(',', '.')) : NaN);
  const tn = num(t), en = num(e);
  if (!Number.isNaN(en)) return !Number.isNaN(tn) && Math.abs(tn - en) < 1e-9;
  const norm = (s: string) => s.toUpperCase().replace(/O/g, '0');
  return norm(t) === norm(e);
}

/** A short reason for a wrong number, when one can be guessed. */
export function wrongReason(typed: string, expected: string): string | null {
  const t = Number(typed.trim().replace(',', '.'));
  const e = Number(expected);
  if (Number.isNaN(t) || Number.isNaN(e)) return null;
  if (e < 0 && Math.abs(t + e) < 1e-9) return 'Toward the chuck, Z is negative. Add the minus sign.';
  if (e > 0 && Math.abs(t * 2 - e) < 1e-9) return 'This field wants the diameter, not the radius.';
  if (e > 0 && Math.abs(t - e * 2) < 1e-9) return 'This field wants the radius: half the diameter.';
  return null;
}
