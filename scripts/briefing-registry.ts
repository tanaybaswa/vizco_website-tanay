/**
 * Fetches a briefing's registry snapshot: the figures for its slice and its featured records.
 *
 *   npm run briefing:registry -- corgi
 *
 * Reads VIZCO_API_KEY (and VIZCO_API_URL) from .env.local. Writes
 * src/content/briefings/<slug>.registry.json; review the diff before committing it.
 */
import { writeFile } from "node:fs/promises";
import type { Briefing } from "../src/content/briefings/types.ts";
import { validateSnapshot, type RegistrySnapshot, type SnapshotCase } from "../src/lib/briefings/snapshot.ts";

const FIRST_YEAR = 2020;

type Term = { key: string; label: string };
type Amount = { usd: number | null; kind: string; quote: string; url: string | null };
type Incident = {
  id: string;
  record_type: string;
  title: string;
  summary: string;
  date: string;
  reports: { title: string; url: string; domain: string; published: string | null }[];
  license: { spdx: string; attribution: string; url: string | null } | null;
  vizco: {
    lines: { value: string; rationale: string }[];
    severity: { band: string };
    agentic: boolean;
    loss: { amounts: Amount[]; headline: { usd: number; kind: string; amount_index: number } | null };
  };
};
type Stats = {
  about: { version: string; sha256: string; records: number };
  records: number;
  of: number;
  by_year: { year: number; total: number; agentic?: number }[];
  loss: { with_loss: number; median_usd: number | null; by_line: { line: string; label: string; n: number; with_loss: number; usd: number; median_usd: number | null }[] };
};

const slug = process.argv[2];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error("Usage: npm run briefing:registry -- <slug>");
  process.exit(1);
}
const KEY = process.env.VIZCO_API_KEY;
const API = (process.env.VIZCO_API_URL ?? "https://platform-api.vizco.app").replace(/\/$/, "");
if (!KEY) {
  console.error("Set VIZCO_API_KEY in .env.local (a personal key from the Vizco platform).");
  process.exit(1);
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${res.status} from ${path}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}

const { briefing } = (await import(`../src/content/briefings/${slug}.ts`)) as { briefing: Briefing };
const { filters, lines, cases } = briefing.registry;
const ids = cases.map((c) => c.id);

const [taxonomy, stats, records] = await Promise.all([
  get<{ lines: Term[]; amount_kinds: Term[] }>("/v1/ai-incidents/taxonomy"),
  get<Stats>(`/v1/ai-incidents/stats?${new URLSearchParams(filters)}`),
  Promise.all(ids.map((id) => get<{ incident: Incident }>(`/v1/ai-incidents/${encodeURIComponent(id)}`).then((r) => r.incident))),
]);

const lineLabel = (k: string) => taxonomy.lines.find((t) => t.key === k)?.label ?? k;
const kindLabel = (k: string) => taxonomy.amount_kinds.find((t) => t.key === k)?.label ?? k;

const toCase = (inc: Incident): SnapshotCase => {
  const head = inc.vizco.loss.headline;
  const amount = head ? inc.vizco.loss.amounts[head.amount_index] : null;
  const report = inc.reports[0];
  return {
    id: inc.id,
    title: inc.title,
    summary: inc.summary,
    date: inc.date,
    recordType: inc.record_type,
    severity: inc.vizco.severity.band,
    agentic: inc.vizco.agentic,
    lines: inc.vizco.lines.map((l) => ({ key: l.value, label: lineLabel(l.value), why: l.rationale })),
    loss: head ? { usd: head.usd, kind: kindLabel(head.kind), quote: amount?.quote ?? "", url: amount?.url ?? null } : null,
    report: report ? { title: report.title, url: report.url, publisher: report.domain, published: report.published } : null,
    credit: inc.license ? { attribution: inc.license.attribution, licence: inc.license.spdx, url: inc.license.url } : null,
  };
};

const snapshot: RegistrySnapshot = {
  fetchedAt: new Date().toISOString(),
  build: { version: stats.about.version, sha256: stats.about.sha256, records: stats.about.records },
  filters,
  slice: {
    records: stats.records,
    of: stats.of,
    withLoss: stats.loss.with_loss,
    medianUsd: stats.loss.median_usd,
    byYear: stats.by_year
      .filter((y) => y.year >= FIRST_YEAR)
      .sort((a, b) => a.year - b.year)
      .map((y) => ({ year: y.year, total: y.total, agentic: y.agentic ?? 0 })),
    byLine: lines.flatMap((key) => {
      const b = stats.loss.by_line.find((x) => x.line === key);
      return b ? [{ key, label: lineLabel(key), n: b.n, withLoss: b.with_loss, usd: b.usd, medianUsd: b.median_usd }] : [];
    }),
  },
  cases: records.map(toCase),
};

const out = `src/content/briefings/${slug}.registry.json`;
await writeFile(out, `${JSON.stringify(validateSnapshot(snapshot, ids), null, 2)}\n`);
console.log(`Wrote ${out}: ${snapshot.slice.records} of ${snapshot.slice.of} records, ${snapshot.cases.length} cases, build ${snapshot.build.version}`);
