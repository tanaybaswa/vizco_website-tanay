/**
 * The words on an instant briefing: what Claude writes, the checks it has to pass, and the plain
 * version we fall back to when there's no model to write it. Pure; no imports from the site, so
 * `node --test` runs it as is.
 */
import { z } from "zod";

export const LINES = {
  tech_eo: "Technology E&O",
  cyber: "Cyber",
  media: "Media liability",
  gl: "General liability",
  epl: "Employment practices",
  do: "Directors and officers",
} as const;
export type LineKey = keyof typeof LINES;
const LINE_KEYS = Object.keys(LINES) as [LineKey, ...LineKey[]];

export const COVER = {
  silent: "Silent on AI",
  excluded: "Often excluded",
  unclear: "Unclear",
} as const;
export type CoverKey = keyof typeof COVER;

/** What the model fills in. Descriptions are its instructions, field by field. */
export const CopySchema = z.object({
  name: z.string().describe("The company's name as it writes it on its own site, short: 'Stripe', not 'Stripe, Inc.' or 'Stripe | Payments'."),
  audience: z
    .enum(["customer", "partner"])
    .describe("'partner' if the company is an insurer, MGA, insurance broker or reinsurer; otherwise 'customer'."),
  what: z.string().describe("One plain sentence on what the company does, from its pages. At most 22 words. Starts with the company name."),
  ai: z
    .string()
    .describe("A short noun phrase for the AI that matters here, as the company would recognise it, e.g. 'the agents Sierra deploys for its customers'. At most 12 words."),
  headline: z
    .string()
    .describe(
      "An imperative sentence that starts with a verb and names the company, about making its AI insurable or closing the gap AI opens in its cover. At most 9 words, ends with a full stop. A person's name is added in front of it, so it must read well after 'Isaak, '.",
    ),
  sub: z.string().describe("One sentence under the headline: what Vizco would do for this company, specific to it. At most 30 words."),
  seen: z
    .array(
      z.object({
        text: z.string().describe("Something the company's own pages say about it, in our words, at most 28 words. A fact, not praise."),
        source: z.string().describe("The exact URL, from the pages provided, of the page that says it."),
      }),
    )
    .describe("Three observations about the company, each from a different page where possible."),
  scenarios: z
    .array(
      z.object({
        title: z.string().describe("What goes wrong, as a short sentence about the company's own AI or product, at most 9 words."),
        what: z.string().describe("The story in two short sentences, concrete to this company's product and customers. At most 45 words."),
        who: z.string().describe("Who would claim against the company and for what, at most 12 words."),
        line: z.enum(LINE_KEYS).describe("The insurance line a claim like this would usually go to."),
        cover: z
          .enum(["silent", "excluded", "unclear"])
          .describe("How standard wording tends to treat it: silent (says nothing about AI), excluded (AI exclusions often remove it), unclear."),
        why: z.string().describe("Why the usual policy might not respond, in one sentence, at most 30 words."),
        vizco: z.string().describe("What Vizco would check, test or monitor so it's covered, in one sentence, at most 30 words."),
      }),
    )
    .describe("Three illustrative scenarios where this company's AI causes a loss. Different lines where it makes sense."),
  cases: z
    .array(z.object({ id: z.string().describe("A case id from the registry cases provided."), why: z.string().describe("Why it matters to this company, at most 35 words.") }))
    .describe("The two registry cases most relevant to this company."),
  steps: z
    .array(z.string())
    .describe(
      "Five lines, one for each of Vizco's steps in order (Assess, Mitigate, Place, Monitor, Report), each about this company, at most 22 words. Don't start with the step's name; it is shown beside the line.",
    ),
  reads: z
    .array(z.object({ slug: z.string().describe("A slug from the reading list provided."), why: z.string().describe("Why this read, for this company, at most 16 words.") }))
    .describe("The three pieces from the reading list most useful to this company, best first."),
  close: z
    .string()
    .describe("The closing invitation to a 30 minute call, naming the company and something concrete to bring, at most 16 words, e.g. 'Bring the three AI workflows that matter most to Ramp.'"),
});
export type CopyDraft = z.infer<typeof CopySchema>;

export type Scenario = CopyDraft["scenarios"][number] & { line: LineKey; cover: CoverKey };
export type Copy = Omit<CopyDraft, "scenarios"> & { scenarios: Scenario[] };

/** What the copy may point at: the pages we read, and the registry cases and reads on offer. */
export type CopyContext = {
  name: string;
  home: string;
  description: string;
  pages: string[];
  caseIds: string[];
  readSlugs: string[];
};

/** Plain words only: no links, markup or em dashes, whitespace collapsed, and a sensible length. */
export function clean(s: string, max: number): string {
  let t = s
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*_`#<>[\]]/g, "")
    .replace(/\s*[—]\s*/g, ", ")
    .replace(/\s+[–]\s+/g, ", ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();
  if (t.length > max) {
    const cut = t.slice(0, max);
    const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("; "));
    t = stop > max * 0.5 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "")}.`;
  }
  return t;
}

export const normalizeUrl = (u: string) => {
  try {
    const x = new URL(u.trim());
    x.hash = "";
    return x.toString().replace(/\/$/, "");
  } catch {
    return "";
  }
};

const DEFAULT_STEPS = (name: string) => [
  `We map the AI ${name} runs and buys, and read ${name}'s policies against it.`,
  `We test ${name}'s AI and its controls, and recommend practical fixes that improve terms.`,
  `We take the evidence to the insurers best suited to ${name}'s AI, and negotiate wording that names it.`,
  `We watch for model updates, new data and new uses, so a change in risk is caught when it happens.`,
  `We keep ${name}'s insurers informed, so cover reflects how its AI works today, and argue any claim.`,
];

/**
 * The model's draft, checked: every fact cites a page we read, every case and read is one we
 * offered, every list has the right length. Fills gaps from the plain version rather than fail,
 * except where the draft is unusable (no scenarios), which throws.
 */
export function validateCopy(draft: CopyDraft, ctx: CopyContext): Copy {
  const plain = templateCopy(ctx);
  const pages = new Map(ctx.pages.map((p) => [normalizeUrl(p), p]));
  const name = clean(draft.name, 40) || ctx.name;

  const seen = draft.seen
    .map((s) => ({ text: clean(s.text, 220), source: pages.get(normalizeUrl(s.source)) ?? "" }))
    .filter((s) => s.text && s.source)
    .slice(0, 3);

  const scenarios = draft.scenarios
    .filter((s) => s.title && s.what && s.line in LINES && s.cover in COVER)
    .slice(0, 3)
    .map((s) => ({
      title: clean(s.title, 90),
      what: clean(s.what, 320),
      who: clean(s.who, 110),
      line: s.line as LineKey,
      cover: s.cover as CoverKey,
      why: clean(s.why, 220),
      vizco: clean(s.vizco, 220),
    }));
  if (scenarios.length < 2) throw new Error("The draft has too few usable scenarios");

  const cases = draft.cases
    .filter((c, i, all) => ctx.caseIds.includes(c.id) && all.findIndex((x) => x.id === c.id) === i)
    .map((c) => ({ id: c.id, why: clean(c.why, 260) }))
    .slice(0, 2);
  for (const c of plain.cases) if (cases.length < 2 && !cases.some((x) => x.id === c.id)) cases.push(c);

  const reads = draft.reads
    .filter((r, i, all) => ctx.readSlugs.includes(r.slug) && all.findIndex((x) => x.slug === r.slug) === i)
    .map((r) => ({ slug: r.slug, why: clean(r.why, 130) }))
    .slice(0, 3);
  for (const r of plain.reads) if (reads.length < 3 && !reads.some((x) => x.slug === r.slug)) reads.push(r);

  const steps =
    draft.steps.length === 5 ? draft.steps.map((s) => clean(s.replace(/^\s*(assess|mitigate|place|monitor|report)\s*[:.\-]\s*/i, ""), 170)) : plain.steps;

  return {
    name,
    audience: draft.audience === "partner" ? "partner" : "customer",
    what: clean(draft.what, 180) || plain.what,
    ai: clean(draft.ai, 100) || plain.ai,
    headline: clean(draft.headline, 90).replace(/[^.!?]$/, (c) => `${c}.`) || plain.headline,
    sub: clean(draft.sub, 240) || plain.sub,
    seen: seen.length ? seen : plain.seen,
    scenarios,
    cases,
    steps,
    reads,
    close: clean(draft.close, 130) || plain.close,
  };
}

/** The briefing without a model: honest, plainer, still about them. */
export function templateCopy(ctx: CopyContext): Copy {
  const n = ctx.name;
  return {
    name: n,
    audience: "customer",
    what: ctx.description ? clean(ctx.description, 180) : `${n}, at ${new URL(ctx.home).hostname}.`,
    ai: `the AI ${n} runs and sells`,
    headline: `Make ${n}'s AI insurable.`,
    sub: `We assess, test and monitor the AI ${n} runs, then place cover written for it, so a claim isn't the first time anyone reads the wording.`,
    seen: ctx.description ? [{ text: clean(ctx.description, 220), source: ctx.home }] : [],
    scenarios: [
      {
        title: `${n}'s AI tells a customer something untrue.`,
        what: `An assistant answers a customer with confidence and gets it wrong. The customer acts on it, and holds ${n} to what it said.`,
        who: "A customer, for what they lost acting on the answer",
        line: "tech_eo",
        cover: "silent",
        why: "Most wordings were written for mistakes people make, and say nothing about what an AI tells a customer.",
        vizco: `We test ${n}'s AI on real customer questions and check its answers stay within ${n}'s own rules.`,
      },
      {
        title: `${n}'s AI shares what it shouldn't.`,
        what: `A prompt or a misconfigured tool gets the AI to reveal another customer's data. Nothing was hacked in the usual sense.`,
        who: "The people whose data it was, and their regulators",
        line: "cyber",
        cover: "unclear",
        why: "Cyber cover is built around breaches of systems; a model saying the wrong thing to the wrong person can fall between definitions.",
        vizco: `We test ${n}'s AI against hidden instructions and data leaks, and record the controls that stop them.`,
      },
      {
        title: `An AI agent at ${n} acts on its own.`,
        what: `An agent with access to real systems sends, pays or deletes something nobody approved. The loss lands before anyone notices.`,
        who: "A client or partner, for the cost of the agent's action",
        line: "tech_eo",
        cover: "excluded",
        why: "New AI exclusions can remove loss caused by an AI's output or action, which is exactly this.",
        vizco: `We map what ${n}'s agents can touch, test their limits, and monitor them after every model update.`,
      },
    ],
    cases: ctx.caseIds.slice(0, 2).map((id) => ({ id, why: `A real loss of the kind ${n}'s AI could cause, and the kind of claim its cover would face.` })),
    steps: DEFAULT_STEPS(n),
    reads: ctx.readSlugs.slice(0, 3).map((slug) => ({ slug, why: `Worth reading before ${n}'s next renewal.` })),
    close: `Bring the AI that matters most to ${n}. We'll show you where its cover stops.`,
  };
}

/** "Make Ramp's AI insurable." with "Isaak" → "Isaak, make Ramp's AI insurable." */
export function personalize(headline: string, first: string | null, company: string): string {
  if (!first) return headline;
  const word = (headline.split(/\s+/)[0] ?? "").replace(/['’]s$/, "").replace(/[^\p{L}\p{N}]/gu, "");
  const keep = !word || word === company.split(/\s+/)[0] || /[A-Z].*[A-Z]/.test(word) || /\d/.test(word);
  return `${first}, ${keep ? headline : headline.charAt(0).toLowerCase() + headline.slice(1)}`;
}
