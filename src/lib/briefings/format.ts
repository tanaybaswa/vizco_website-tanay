/** Display helpers for briefings. */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** 1175 → "1,175" */
export const count = (n: number) => n.toLocaleString("en-US");

/** A reported amount, compact: $1.95B, $1.8M, $441K, $9,800 */
export function money(usd: number): string {
  const trim = (v: number) => v.toFixed(v < 10 ? 2 : 1).replace(/\.?0+$/, "");
  if (usd >= 1e9) return `$${trim(usd / 1e9)}B`;
  if (usd >= 1e6) return `$${trim(usd / 1e6)}M`;
  if (usd >= 1e4) return `$${Math.round(usd / 1e3)}K`;
  return `$${count(usd)}`;
}

/** A registry date at whatever precision it has: "2026", "Feb 2026", "4 May 2026" */
export function registryDate(d: string): string {
  const [y, m, day] = d.split("-").map(Number);
  if (!m) return String(y);
  if (!day) return `${MONTHS[m - 1]} ${y}`;
  return `${day} ${MONTHS[m - 1]} ${y}`;
}

/** "2026-11-30" → "30 November 2026" */
export function longDate(d: string): string {
  const [y, m, day] = d.split("-").map(Number);
  return `${day} ${MONTHS_LONG[m - 1]} ${y}`;
}
