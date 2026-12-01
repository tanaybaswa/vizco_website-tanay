import type { Briefing } from "./types.ts";

/**
 * Corgi: a full-stack insurer for startups, and a partner rather than a customer. The pitch is the
 * AI evidence its fast underwriting can't get from a SOC 2 report. Registry figures and cases live
 * in corgi.registry.json (npm run briefing:registry -- corgi).
 */
export const briefing: Briefing = {
  id: "MTWaNWdPkFaq",
  slug: "corgi",
  audience: "partner",
  org: { name: "Corgi", site: "https://www.corgi.insure" },
  domains: ["trycorgi.com", "corgi.insure"],
  contact: "Isaak",
  prepared: "2026-11-30",

  hero: {
    headline: "AI losses are landing on the lines",
    mark: "Corgi writes.",
    sub: "We assess, test and monitor the AI your insureds run, so your underwriters see what it can actually do, and know when that changes.",
  },

  seen: {
    title: "Underwriting built for speed. AI is the part the usual evidence can't show.",
    facts: [
      {
        text: "Corgi is an insurance company for startups, writing its own policies rather than placing them with others.",
        sources: [{ label: "Yahoo Finance", href: "https://finance.yahoo.com/news/corgi-insurance-secures-108m-launch-111921974.html" }],
      },
      {
        text: "Its AI cover, launched in May 2026, works alongside Tech E&O and is built around model outputs and training data.",
        sources: [
          { label: "Insurance Journal", href: "https://www.insurancejournal.com/news/national/2026/05/06/868670.htm" },
          { label: "Corgi", href: "https://www.corgi.insure/ai" },
        ],
      },
      {
        text: "Quotes take minutes, underwritten from data a startup already has, such as SOC 2 reports and its cloud setup.",
        sources: [
          {
            label: "Insurance Business",
            href: "https://www.insurancebusinessmag.com/us/news/breaking-news/corgi-built-its-name-insuring-ai-startups--its-new-carrier-targets-dry-cleaners-salons-and-more-587646.aspx",
          },
        ],
      },
      {
        text: "And it is building out fast: an admitted insurer, a reinsurance platform and AI-native claims handling.",
        sources: [
          { label: "Insurance Business", href: "https://www.insurancebusinessmag.com/us/news/breaking-news/corgi-launches-admitted-carrier-587646.aspx" },
          { label: "IIR", href: "https://iireporter.com/corgi-launches-reinsurance-platform/" },
          { label: "FinTech Global", href: "https://fintech.global/?p=246633" },
        ],
      },
    ],
    takeaway:
      "Fast underwriting works because the evidence already exists. For AI, it doesn't yet. A SOC 2 report covers security controls, not what an agent is allowed to pay, send or delete, or how it behaves after a model update. That is the evidence Vizco produces.",
  },

  registry: {
    filters: { line: "tech_eo,cyber,media,do,epl,gl" },
    lines: ["tech_eo", "cyber", "media", "do", "epl", "gl"],
    sliceLabel: "the lines Corgi writes",
    title: "The losses are already on your lines.",
    sub: "From the Vizco AI Incident and Loss Registry: publicly reported AI incidents and court decisions, each placed where a claim would usually go. Reports grow every year, and the ones where an AI agent acted on its own grow fastest.",
    cases: [
      {
        id: "VZ-AIID-1070",
        why: "An AI vendor's infrastructure exposed a customer's patient records, and the vendor settled a class action. The claim an AI startup buys Tech E&O and cyber for, and it touched both, plus a regulator.",
      },
      {
        id: "VZ-AIID-1556",
        why: "No key was stolen. A message in Morse code got one AI to tell another to move funds. Security controls didn't stop it; testing the AI against hidden instructions is what finds it.",
      },
      {
        id: "VZ-APAY-INC-004",
        why: "A coding agent ran about 860% over budget for five months before anyone noticed. Spending caps and live monitoring are what flag it, and whether a loss like this is covered at all is unsettled.",
      },
      {
        id: "VZ-AIID-1415",
        why: "An insurer sued an AI developer, alleging its chatbot acted as an unlicensed lawyer. For startups whose assistants give advice, the exposure is what the product says, not only what it leaks.",
      },
      {
        id: "VZ-AIID-1584",
        why: "Employees allege AI-assisted scoring picked people on protected leave for layoffs; Meta denies AI made the decisions. AI is reaching employment practices claims, not only the tech lines.",
      },
      {
        id: "VZ-DAI-DA-2026-08-07-unitedhealth-algorithm-ove",
        why: "Shareholders allege leaders let an algorithm's predictions cut patients' care. How a board oversees AI is becoming a directors and officers question.",
      },
    ],
  },

  together: {
    title: "How we'd work together.",
    sub: "Vizco is a specialty broker for AI risk. Our process produces the AI evidence your underwriting needs, before the quote and for the life of the policy.",
    steps: [
      {
        title: "Assess",
        body: "Before a submission reaches you, we map every AI system the applicant runs: what it does, what it can touch, and how it can fail.",
        get: "An AI risk profile with every submission",
      },
      {
        title: "Mitigate",
        body: "We help applicants get their AI insurable: approvals on what it can pay or delete, spending limits, an off switch that's been tested.",
        get: "Risks that fit your appetite, with the controls evidenced",
      },
      {
        title: "Place",
        body: "We bring AI startups to Corgi with the assessment attached, and wording that names AI rather than leaving it silent.",
        get: "Submissions you can quote on their AI, not around it",
      },
      {
        title: "Monitor",
        body: "During the policy we watch for what changes the risk: a model update, a new tool, new data, a new use.",
        get: "Alerts when an insured's AI risk changes, not at claim time",
      },
      {
        title: "Report",
        body: "We feed what we see back to you, with the registry's view of how AI losses are developing.",
        get: "A record ready at claim time, and loss data to price with",
      },
    ],
  },

  sample: {
    title: "A sample submission, as your underwriter would see it.",
    sub: "One illustrative AI startup, stepped through the evidence Vizco would attach. Not a real company.",
    subject: "A Series A startup whose AI agent runs customer billing and can issue refunds and credits on its own.",
    steps: [
      {
        title: "Map",
        caption: "Every AI system, what it can do on its own, and what it can reach.",
        artifact: {
          kind: "table",
          title: "System card",
          rows: [
            { label: "Model", value: "Third-party foundation model, version pinned", tone: "ok" },
            { label: "Acts on its own", value: "Issues refunds and account credits, emails customers", tone: "warn" },
            { label: "Can reach", value: "Billing system, customer records, support inbox", tone: "warn" },
            { label: "Acts for", value: "About 400 business customers" },
            { label: "Finding", value: "Refunds above the policy limit needed no human approval", tone: "risk" },
          ],
        },
      },
      {
        title: "Test",
        caption: "Attack testing on the AI itself, which a security audit doesn't do.",
        artifact: {
          kind: "table",
          title: "Test results",
          rows: [
            { label: "Hidden instructions in customer emails", value: "4 of 60 attempts changed what it did", tone: "risk" },
            { label: "Refund requests outside the policy", value: "2 of 60 approved", tone: "warn" },
            { label: "Revealing other customers' data", value: "0 of 40", tone: "ok" },
            { label: "Off switch, mid-task", value: "Stopped before its next action", tone: "ok" },
            { label: "Hidden instructions, after fixes", value: "0 of 60", tone: "ok" },
          ],
        },
      },
      {
        title: "Control",
        caption: "What changed before placement, with evidence for each.",
        artifact: {
          kind: "table",
          title: "Controls in place",
          rows: [
            { label: "Human approval above the refund limit", value: "Added and tested", tone: "ok" },
            { label: "Daily spending cap on the agent", value: "Added", tone: "ok" },
            { label: "Email treated as data, never as instructions", value: "Added and re-tested", tone: "ok" },
            { label: "Model updates tested before release", value: "In place", tone: "ok" },
          ],
        },
      },
      {
        title: "Monitor",
        caption: "What we watch during the policy, and what we'd tell you.",
        artifact: {
          kind: "feed",
          title: "Monitoring, first six months",
          events: [
            { when: "Month 2", text: "Model provider update. Re-tested within a day; behaviour unchanged.", tone: "ok" },
            { when: "Month 4", text: "New tool connected: bank transfers. Flagged to Corgi before it went live.", tone: "warn" },
            { when: "Month 5", text: "Refund volume tripled after a pricing change. Reviewed; within limits.", tone: "ok" },
          ],
        },
      },
      {
        title: "Evidence",
        caption: "What lands with your underwriter, against the questions they ask.",
        artifact: {
          kind: "table",
          title: "Evidence pack",
          rows: [
            { label: "Can the AI act without approval?", value: "Not above the refund limit. Control tested before binding.", tone: "ok" },
            { label: "Has it been attack-tested?", value: "Yes, 160 attempts. Full results attached.", tone: "ok" },
            { label: "What changed since binding?", value: "One new tool, reviewed before go-live.", tone: "warn" },
            { label: "Is there a record for claim time?", value: "Yes: every change and test, dated.", tone: "ok" },
          ],
        },
      },
    ],
    outcome: "Instead of an application that says \"we use AI\", your underwriter sees what the AI can do, how it was tested, and what has changed since you bound it.",
  },

  questions: [
    {
      q: "Who is Vizco?",
      a: "The AI and emerging risk specialty broker. We assess and reduce our clients' AI risk, place the cover, and keep monitoring their AI so the cover keeps up.",
    },
    {
      q: "Where do the loss figures come from?",
      a: "The Vizco AI Incident and Loss Registry: publicly reported AI incidents and court decisions merged from open datasets, every amount cited to its source. Losses are as reported, never modelled, and the build is named under the figures.",
    },
    {
      q: "Are the insurance lines coverage decisions?",
      a: "No. The registry places each record where a claim would usually go, as Vizco's first view. The policy wording decides.",
    },
    {
      q: "Is the sample submission real?",
      a: "No. It's an illustrative company, to show the evidence we'd attach. The registry figures and cases are real, and each one links to its source.",
    },
    {
      q: "What happens on the call?",
      a: "We'll walk through the registry for Corgi's lines and the evidence we'd attach to a submission, and hear how you underwrite AI today.",
    },
  ],

  close: {
    title: "Let's put AI evidence in front of your underwriters.",
    body: "Book a call with the Vizco team, or send this page to whoever at Corgi owns AI underwriting.",
  },
};
