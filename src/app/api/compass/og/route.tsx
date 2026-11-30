import { compassImage } from "@/lib/compass/og";
import { COMPASS_ENABLED } from "@/lib/flags";

/**
 * The Compass page's share image. A plain route rather than opengraph-image.tsx, which Next
 * attaches to /compass on its own, even while the flag is off.
 */
export const dynamic = "force-static";

export async function GET() {
  if (!COMPASS_ENABLED) return new Response("Not found", { status: 404 });
  return compassImage();
}
