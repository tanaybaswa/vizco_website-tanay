/**
 * A briefing's registry snapshot: the figures and featured records it shows, fetched once by
 * scripts/briefing-registry.ts and reviewed in the diff. Pages read the snapshot, never the API.
 */

export type SnapshotCase = {
  id: string;
  title: string;
  summary: string;
  /** YYYY, YYYY-MM or YYYY-MM-DD, as precise as the registry knows it */
  date: string;
  recordType: string;
  severity: string;
  agentic: boolean;
  /** Where a claim would usually go, and why. Vizco v0: not a coverage decision. */
  lines: { key: string; label: string; why: string }[];
  /** The headline reported loss, in its source's words, or null when none is stated */
  loss: { usd: number; kind: string; quote: string; url: string | null } | null;
  /** The first report, to link from the page */
  report: { title: string; url: string; publisher: string; published: string | null } | null;
  /** The dataset the record comes from, credited as its licence asks */
  credit: { attribution: string; licence: string; url: string | null } | null;
};

export type YearCount = { year: number; total: number; agentic: number };

export type RegistrySnapshot = {
  fetchedAt: string;
  build: { version: string; sha256: string; records: number };
  filters: Record<string, string>;
  slice: {
    /** Records in the slice, of the registry's total */
    records: number;
    of: number;
    withLoss: number;
    medianUsd: number | null;
    byYear: YearCount[];
    byLine: { key: string; label: string; n: number; withLoss: number; usd: number; medianUsd: number | null }[];
  };
  cases: SnapshotCase[];
};

const fail = (why: string): never => {
  throw new Error(`Bad registry snapshot: ${why}`);
};

/** Checks a snapshot is whole and holds every featured case. Returns it, or throws saying what's wrong. */
export function validateSnapshot(s: unknown, caseIds: string[]): RegistrySnapshot {
  if (!s || typeof s !== "object") return fail("no snapshot object");
  const snap = s as RegistrySnapshot;
  if (!snap.build?.version || !snap.build.sha256) fail("missing the registry build");
  const sl = snap.slice;
  if (!sl || typeof sl.records !== "number" || !Array.isArray(sl.byYear) || !Array.isArray(sl.byLine)) fail("missing the slice figures");
  if (!Array.isArray(snap.cases)) fail("missing cases");
  for (const id of caseIds) {
    const c = snap.cases.find((x) => x.id === id);
    if (!c) fail(`featured case ${id} is not in the snapshot`);
    else if (!c.title || !c.summary || !c.date || !Array.isArray(c.lines)) fail(`case ${id} is incomplete`);
  }
  return snap;
}

/** How a count moved from the first year given to the last, and roughly how many times over. */
export function growth(byYear: YearCount[], key: "total" | "agentic") {
  if (byYear.length < 2) return null;
  const a = byYear[0];
  const b = byYear[byYear.length - 1];
  return { from: { year: a.year, n: a[key] }, to: { year: b.year, n: b[key] }, times: a[key] > 0 ? Math.round(b[key] / a[key]) : null };
}
