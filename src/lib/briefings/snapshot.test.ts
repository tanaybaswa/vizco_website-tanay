import { test } from "node:test";
import assert from "node:assert/strict";
import { growth, validateSnapshot, type RegistrySnapshot } from "./snapshot.ts";

const CASE = {
  id: "VZ-1",
  title: "An agent overspent",
  summary: "It ran over budget.",
  date: "2026-02",
  recordType: "incident",
  severity: "S3",
  agentic: true,
  lines: [{ key: "tech_eo", label: "Technology E&O", why: "The AI failed to perform" }],
  loss: { usd: 1800000, kind: "cost", quote: "Amount: $1,800,000", url: "https://example.com/a" },
  report: { title: "Report", url: "https://example.com/a", publisher: "example.com", published: "2026-07-31" },
  credit: { attribution: "Dataset, INC-004", licence: "CC-BY-4.0", url: "https://creativecommons.org/licenses/by/4.0/" },
};

const SNAP: RegistrySnapshot = {
  fetchedAt: "2026-11-30T00:00:00.000Z",
  build: { version: "2026-11-23+1.0", sha256: "abc", records: 5149 },
  filters: { line: "tech_eo" },
  slice: {
    records: 181,
    of: 5149,
    withLoss: 35,
    medianUsd: 179200,
    byYear: [
      { year: 2024, total: 139, agentic: 10 },
      { year: 2026, total: 412, agentic: 170 },
    ],
    byLine: [{ key: "tech_eo", label: "Technology E&O", n: 181, withLoss: 35, usd: 1951475349, medianUsd: 179200 }],
  },
  cases: [CASE],
};

test("validateSnapshot passes a complete snapshot through", () => {
  assert.equal(validateSnapshot(SNAP, ["VZ-1"]), SNAP);
});

test("validateSnapshot throws when a featured case is missing", () => {
  assert.throws(() => validateSnapshot(SNAP, ["VZ-1", "VZ-2"]), /VZ-2/);
});

test("validateSnapshot throws on a malformed snapshot", () => {
  assert.throws(() => validateSnapshot({ ...SNAP, slice: undefined }, ["VZ-1"]), /slice/);
  assert.throws(() => validateSnapshot({ ...SNAP, cases: [{ ...CASE, title: "" }] }, ["VZ-1"]), /VZ-1/);
  assert.throws(() => validateSnapshot(null, []), /snapshot/);
});

test("growth compares the first and last year in the slice", () => {
  assert.deepEqual(growth(SNAP.slice.byYear, "agentic"), { from: { year: 2024, n: 10 }, to: { year: 2026, n: 170 }, times: 17 });
  assert.deepEqual(growth(SNAP.slice.byYear, "total"), { from: { year: 2024, n: 139 }, to: { year: 2026, n: 412 }, times: 3 });
  assert.equal(growth([], "total"), null);
});
