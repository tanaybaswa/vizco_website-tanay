import type { SnapshotCase } from "@/lib/briefings/snapshot";
import type { Copy } from "./copy";
import type { Read } from "./pools";
import type { SiteImage } from "./read";

/**
 * An instant briefing: built in seconds from a company's own website for whoever typed a work
 * email at /for. Stored whole, so a page reads the same tomorrow as it did today, whatever
 * happens to the site, the registry snapshot or the model.
 */
export type InstantBriefing = {
  v: 1;
  /** Content id. Pages (one per person) point at it. */
  id: string;
  domain: string;
  /** The homepage we read, after redirects */
  home: string;
  /** YYYY-MM-DD */
  prepared: string;
  createdAt: string;
  brand: { name: string; icon: string | null; color: string | null; images: SiteImage[] };
  copy: Copy;
  /** The pages we read, which every fact on the page cites */
  pages: { url: string; title: string }[];
  registry: {
    build: { version: string; records: number };
    records: number;
    of: number;
    byYear: { year: number; total: number; agentic: number }[];
    label: string;
  };
  cases: (SnapshotCase & { why: string })[];
  reads: (Read & { why: string })[];
  made: { by: "claude" | "template"; model?: string; fast?: boolean; ms: number; note?: string };
};

/** One person's page: the briefing, and the first name it greets them by. */
export type BriefingPage = { cid: string; first: string | null; created: string };

export type StepKey = "read" | "brand" | "registry" | "write" | "check";

/** What /api/for/start streams, one JSON object per line. */
export type BuildEvent =
  | { t: "step"; step: StepKey; state: "active" | "done"; label: string }
  | { t: "brand"; name: string; icon: string | null; color: string | null; images: string[] }
  | { t: "draft"; field: "headline" | "scenario"; text: string }
  | { t: "done"; url: string; name: string }
  | { t: "error"; message: string };
