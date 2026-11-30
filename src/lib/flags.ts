/**
 * Feature flags. Each one is off unless its env var is "true". They're NEXT_PUBLIC_ so the
 * server and the browser read the same value, and both bake it in at build time, so changing
 * one in Vercel takes a redeploy.
 */

/**
 * The AI Cover Compass (/compass and /api/compass). Off: no nav, footer, strip or hero link,
 * not in the sitemap, and its pages and API answer 404. The admin export stays up, so votes
 * already collected can still be pulled.
 */
export const COMPASS_ENABLED = process.env.NEXT_PUBLIC_COMPASS_ENABLED === "true";
