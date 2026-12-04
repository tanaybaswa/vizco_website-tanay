/**
 * Takes an instant briefing down.
 *
 *   npm run briefing:revoke -- <page id>       one person's page (/for/<page id>)
 *   npm run briefing:revoke -- <briefing id>   the briefing, for every page that uses it
 *
 * Reads KV_REST_API_URL and KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL and _TOKEN) from
 * .env.local: the production Redis, from Vercel's Storage tab. Keys as in
 * src/lib/briefings/instant/store.ts.
 */
const id = process.argv[2];
if (!id || !/^[A-Za-z0-9]{8,32}$/.test(id)) {
  console.error("Usage: npm run briefing:revoke -- <page id or briefing id>");
  process.exit(1);
}
const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
if (!url || !token) {
  console.error("Set KV_REST_API_URL and KV_REST_API_TOKEN in .env.local (Vercel, Storage, your Upstash database).");
  process.exit(1);
}

async function redis(...cmds: (string | number)[][]): Promise<unknown[]> {
  const res = await fetch(`${url!.replace(/\/$/, "")}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
  });
  if (!res.ok) throw new Error(`Redis responded ${res.status}`);
  return ((await res.json()) as { result: unknown }[]).map((r) => r.result);
}

const [page, content] = await redis(["GET", `for:page:${id}`], ["GET", `for:content:${id}`]);
if (typeof page === "string") {
  await redis(["DEL", `for:page:${id}`]);
  console.log(`Removed page ${id}. /for/${id} now 404s.`);
} else if (typeof content === "string") {
  const { domain } = JSON.parse(content) as { domain: string };
  await redis(["DEL", `for:content:${id}`], ["DEL", `for:domain:${domain}`]);
  console.log(`Removed briefing ${id} for ${domain}. Every page using it now 404s; the next visitor from ${domain} gets a fresh one.`);
} else {
  console.log(`Nothing found for ${id}.`);
}

export {};
