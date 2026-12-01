import { BRIEFINGS } from "@/content/briefings";
import { domainOf, findByEmail } from "@/lib/briefings/match";
import { firstNameFrom, isFreeMail } from "@/lib/briefings/instant/email";
import { buildBriefing } from "@/lib/briefings/instant/generate";
import { SiteUnreachable } from "@/lib/briefings/instant/read";
import { durable, newPage, over, recentFor, saveBriefing } from "@/lib/briefings/instant/store";
import type { BuildEvent } from "@/lib/briefings/instant/types";

/**
 * The way in: a work email in, a briefing out, with every step streamed as it happens (one JSON
 * object per line, see BuildEvent). A hand-written briefing for the domain wins; then one built
 * for the same company in the last 30 days, with this person's name on it; otherwise a new one,
 * built from the company's website in seconds.
 *
 * Alpha: we don't check the address exists or belongs to whoever typed it, so anyone can try
 * any company. Personal mail providers are turned away, since there's no company site to read.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DAILY_CAP = Number(process.env.BRIEFING_DAILY_CAP) || 300;

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";

  let email: unknown;
  try {
    const text = await req.text();
    if (text.length > 2_000) return json({ error: "Enter a work email address." }, 400);
    email = (JSON.parse(text) as { email?: unknown } | null)?.email;
  } catch {
    return json({ error: "Enter a work email address." }, 400);
  }
  const domain = typeof email === "string" ? domainOf(email) : null;
  if (typeof email !== "string" || !domain) return json({ error: "Enter a work email address." }, 400);
  if (isFreeMail(domain)) return json({ error: "Use your work email. We build your briefing from your company's website." }, 400);
  if (await over(`ip:${ip}`, 20, 600)) return json({ error: "Too many tries. Give it a few minutes." }, 429);

  const first = firstNameFrom(email);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (e: BuildEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));
        } catch {
          /* the reader went away; finish the work anyway so the page exists */
        }
      };
      try {
        const written = findByEmail(email, BRIEFINGS);
        if (written) {
          emit({ t: "done", url: `/for/${written.id}`, name: written.org.name });
          return;
        }

        const recent = await recentFor(domain);
        if (recent) {
          emit({ t: "brand", name: recent.brand.name, icon: recent.brand.icon, color: recent.brand.color, images: recent.brand.images.slice(0, 8).map((i) => i.url) });
          emit({ t: "step", step: "read", state: "done", label: `Found ${recent.brand.name}'s briefing from ${recent.prepared}` });
          const pid = await newPage(recent.id, first);
          emit({ t: "done", url: `/for/${pid}`, name: recent.brand.name });
          return;
        }

        if ((await over(`build-ip:${ip}`, 6, 600)) || (await over("build-day", DAILY_CAP, 86_400))) {
          emit({ t: "error", message: "We're building a lot of briefings right now. Try again in a few minutes, or talk to us." });
          return;
        }

        const b = await buildBriefing(domain, emit, first);
        await saveBriefing(b);
        const pid = await newPage(b.id, first);
        if (!durable()) console.warn("Instant briefings: no Redis configured; this page lives in this server's memory only.");
        emit({ t: "done", url: `/for/${pid}`, name: b.brand.name });
      } catch (e) {
        if (e instanceof SiteUnreachable) emit({ t: "error", message: e.message });
        else {
          console.error("Instant briefing failed", e);
          emit({ t: "error", message: "Something went wrong building your briefing. Try again, or talk to us." });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
