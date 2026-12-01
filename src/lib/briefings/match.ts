/**
 * Who a briefing is for: work email in, briefing out. Plain functions with no imports, so the
 * route, the registry script and `node --test` all use the same code.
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

/**
 * A fixed-window rate limit kept in memory. On serverless it holds per instance, which is enough
 * to slow someone guessing domains; it is not a security boundary. Returns true when `key` is over.
 */
export function createLimiter(max: number, windowMs: number) {
  const hits = new Map<string, { start: number; n: number }>();
  return (key: string, now = Date.now()): boolean => {
    const h = hits.get(key);
    if (!h || now - h.start >= windowMs) {
      if (hits.size > 10_000) hits.clear();
      hits.set(key, { start: now, n: 1 });
      return false;
    }
    h.n += 1;
    return h.n > max;
  };
}
