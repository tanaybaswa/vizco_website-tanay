/**
 * Where instant briefings are kept: the same Redis as the Compass (Upstash, from the Vercel
 * Marketplace), or memory when it isn't set up. Memory is fine on one machine; on Vercel a page
 * made on one instance can't be opened from another, so production needs Redis. Server only.
 *
 *   for:content:<cid>   the briefing, kept until revoked
 *   for:domain:<domain> the latest briefing's id for a domain, reused for 30 days
 *   for:page:<pid>      one person's page: { cid, first }, kept until revoked
 *
 * To take a page down: npm run briefing:revoke -- <page id or briefing id>
 */
import { getStore } from "@/lib/compass/store";
import { newId } from "./generate";
import type { BriefingPage, InstantBriefing } from "./types";

const REUSE_SECONDS = 30 * 24 * 3600;
const key = {
  content: (id: string) => `for:content:${id}`,
  domain: (d: string) => `for:domain:${d}`,
  page: (id: string) => `for:page:${id}`,
};

/** True when pages made here can be opened anywhere (Redis), false when they live in this process only. */
export const durable = () =>
  !!((process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL) && (process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN));

function parse<T>(raw: unknown): T | null {
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** The briefing built for this domain in the last 30 days, if there is one. */
export async function recentFor(domain: string): Promise<InstantBriefing | null> {
  const [cid] = await getStore().exec([["GET", key.domain(domain)]]);
  if (typeof cid !== "string") return null;
  const [raw] = await getStore().exec([["GET", key.content(cid)]]);
  return parse<InstantBriefing>(raw);
}

export async function saveBriefing(b: InstantBriefing): Promise<void> {
  await getStore().exec([
    ["SET", key.content(b.id), JSON.stringify(b)],
    ["SET", key.domain(b.domain), b.id, "EX", REUSE_SECONDS],
  ]);
}

/** A new page for one person, on an existing briefing. Returns its id. */
export async function newPage(cid: string, first: string | null): Promise<string> {
  const id = newId();
  const page: BriefingPage = { cid, first, created: new Date().toISOString() };
  await getStore().exec([["SET", key.page(id), JSON.stringify(page), "NX"]]);
  return id;
}

export async function loadPage(id: string): Promise<{ page: BriefingPage; briefing: InstantBriefing } | null> {
  if (!/^[A-Za-z0-9]{8,32}$/.test(id)) return null;
  const [rawPage] = await getStore().exec([["GET", key.page(id)]]);
  const page = parse<BriefingPage>(rawPage);
  if (!page) return null;
  const [rawContent] = await getStore().exec([["GET", key.content(page.cid)]]);
  const briefing = parse<InstantBriefing>(rawContent);
  return briefing ? { page, briefing } : null;
}

/**
 * Fixed-window counters in the store, so limits hold across instances when Redis is set up.
 * Returns true when this hit puts `name` over `max` for the window.
 */
export async function over(name: string, max: number, windowSeconds: number): Promise<boolean> {
  const k = `for:limit:${name}:${Math.floor(Date.now() / 1000 / windowSeconds)}`;
  const [n] = await getStore().exec([
    ["INCR", k],
    ["EXPIRE", k, windowSeconds * 2],
  ]);
  return Number(n) > max;
}
