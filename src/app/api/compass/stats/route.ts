import { readStats } from "@/lib/compass/server";
import { COMPASS_ENABLED } from "@/lib/flags";

export const dynamic = "force-dynamic";

/** Live results for the Compass: counts per item, archetype shares and the map's dots. */
export async function GET() {
  if (!COMPASS_ENABLED) return new Response("Not found", { status: 404 });
  try {
    const stats = await readStats();
    return Response.json(stats, {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=15, stale-while-revalidate=60" },
    });
  } catch (err) {
    console.error("Compass stats failed", err);
    return Response.json({ live: false, players: 0, founders: 0, items: {}, archetypes: {}, dots: [] }, { status: 503 });
  }
}
