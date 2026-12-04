/**
 * Who a briefing is for: work email in, briefing out. Plain functions with no imports, so the
 * route, the registry script and `node --test` all use the same code. Rate limits live in
 * src/lib/briefings/instant/store.ts, in Redis, so they hold across instances.
 */

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** The domain of one work email address, lowercased, or null when it isn't one. */
export function domainOf(email: string): string | null {
  const s = email.trim().toLowerCase();
  if (s.length > 254 || /\s/.test(s)) return null;
  const at = s.indexOf("@");
  if (at < 1 || at !== s.lastIndexOf("@")) return null;
  const domain = s.slice(at + 1).replace(/\.$/, "");
  const labels = domain.split(".");
  if (labels.length < 2 || !labels.every((l) => LABEL.test(l))) return null;
  return domain;
}

/** True when `domain` is one of `allowed`, or a subdomain of one. */
export function matchesDomain(domain: string, allowed: string[]): boolean {
  return allowed.some((a) => domain === a || domain.endsWith(`.${a}`));
}

/** The briefing whose domains include this address's domain, or null. */
export function findByEmail<T extends { domains: string[] }>(email: string, list: T[]): T | null {
  const domain = domainOf(email);
  return domain ? (list.find((b) => matchesDomain(domain, b.domains)) ?? null) : null;
}
