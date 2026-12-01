/**
 * A briefing: one private page, made for one organization, at /for/<id>. The same fields serve a
 * partner (an insurer, a broker) and a customer; only the words change. See docs/briefings.md.
 */

/** A link beside a claim. Every fact on a briefing has at least one. */
export type BriefingSource = { label: string; href: string };

export type BriefingFact = { text: string; sources: BriefingSource[] };

export type Tone = "ok" | "warn" | "risk";

/** What a sample step shows: a table of findings, or a timeline of events. */
export type Artifact =
  | { kind: "table"; title: string; rows: { label: string; value: string; tone?: Tone }[] }
  | { kind: "feed"; title: string; events: { when: string; text: string; tone?: Tone }[] };

export type SampleStep = { title: string; caption: string; artifact: Artifact };

export type Briefing = {
  /** Random and unguessable: the page lives at /for/<id>. Never derive it from the name. */
  id: string;
  /** Internal name. Names the registry snapshot beside this file: <slug>.registry.json */
  slug: string;
  audience: "partner" | "customer";
  org: { name: string; site: string };
  /** Work email domains that open this briefing at /for. Subdomains match too. */
  domains: string[];
  /** First name of the person it was prepared for, if there is one */
  contact?: string;
  /** When it was prepared, as YYYY-MM-DD */
  prepared: string;

  /** The headline reads `headline` then `mark`, the closing words, set in the black block */
  hero: { headline: string; mark: string; sub: string };

  /** What we see at their organization, every fact cited, and what it means */
  seen: { title: string; facts: BriefingFact[]; takeaway: string };

  /** The slice of the AI Incident and Loss Registry that matters to them */
  registry: {
    /** Registry API filters, as the list and stats routes take them */
    filters: Record<string, string>;
    /** Lines to break the slice down by, registry keys in display order */
    lines: string[];
    /** Names the slice in copy, such as "the lines Corgi writes" */
    sliceLabel: string;
    title: string;
    sub: string;
    /** Registry records to feature, by id, each with why it matters to them */
    cases: { id: string; why: string }[];
  };

  together: { title: string; sub: string; steps: { title: string; body: string; get: string }[] };

  /** An illustrative walkthrough. Always labeled as a sample on the page. */
  sample: { title: string; sub: string; subject: string; steps: SampleStep[]; outcome: string };

  questions: { q: string; a: string }[];

  close: { title: string; body: string };
};
