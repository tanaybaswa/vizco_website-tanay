import { BRIEFINGS } from "@/content/briefings";
import { createLimiter, domainOf, findByEmail } from "@/lib/briefings/match";

/**
 * The way in to a briefing: a work email in, the briefing's address out, or "none". The lookup
 * stays on the server so the list of briefings never reaches the browser. Nothing is stored.
 */
export const dynamic = "force-dynamic";

const overLimit = createLimiter(20, 10 * 60_000);

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  if (overLimit(ip)) return json({ error: "Too many tries. Give it a few minutes." }, 429);

  let email: unknown;
  try {
    const text = await req.text();
    if (text.length > 2_000) return json({ error: "Enter a work email address." }, 400);
    email = (JSON.parse(text) as { email?: unknown } | null)?.email;
  } catch {
    return json({ error: "Enter a work email address." }, 400);
  }
  if (typeof email !== "string" || !domainOf(email)) return json({ error: "Enter a work email address." }, 400);

  const b = findByEmail(email, BRIEFINGS);
  return b ? json({ found: true, url: `/for/${b.id}`, org: b.org.name }) : json({ found: false });
}
