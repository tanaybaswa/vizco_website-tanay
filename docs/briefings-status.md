# Briefings: where this stands, and what's next

Note of 30 Nov 2026. Read this before picking the work up. The original design is in
`docs/briefings.md`; this note supersedes its choice of approach.

## The goal

A Giga-style personalized page (reference: giga.ai/tailored/p/BcyxvALO). Someone enters a work
email, for **any** domain, Vizco researches the company on the spot, and they get a persistent,
shareable page made for them, with a way to book a call. Partners first (Corgi, through Isaak),
but it has to work for customers too.

## What exists

Live on `main`, at `/for` and `/for/<id>`:

- **The page.** One design that renders any briefing: co-branded hero ("Vizco × Corgi, prepared
  for Isaak") with "Talk to us" (the booking calendar) and "Send to your team"; cited facts about
  the company; the registry slice that matters to them (by year with AI-agent incidents
  highlighted, by line, six featured cases with reported losses, sources and dataset credits); how
  we'd work together; an interactive sample, labeled as illustrative; questions; a closing call to
  action. Responsive, keyboard accessible, `noindex`, not in the sitemap, `llms.txt` or nav.
- **The format.** `src/content/briefings/types.ts`. Every page is this structured data, so a
  generator can produce it for any company. It is audience-neutral (partner or customer).
- **Registry data.** `scripts/briefing-registry.ts` pulls figures and cases from the Vizco AI
  Incident and Loss Registry into a reviewed snapshot (`<slug>.registry.json`). Real, cited data,
  not generated copy. For Corgi: 1,175 reported incidents and court decisions on its lines;
  AI-agent incidents from 10 in 2024 to 170 so far in 2026.
- **One briefing: Corgi** (`/for/MTWaNWdPkFaq`), written by hand from public sources.
- **The way in.** `/for` takes a work email and looks the domain up on the server
  (`/api/for/enter`), rate limited, nothing stored.
- **Tests.** `npm test`: email matching, lookalike domains, the rate limit, snapshot checks.

## What's wrong with it

- **It isn't the Giga experience.** Only prepared briefings open. Every other domain gets "We
  don't have a briefing for <domain> yet". The core interaction, type any domain and get a page,
  is missing. The design chose hand-prepared pages (approach 1 in `docs/briefings.md`); that was
  the wrong call for what we want.
- **Corgi's content is hand-written.** It reads well, but it doesn't scale.
- **The rate limit is in memory**, so it holds per server instance only.

## Next: generate a briefing for any domain

Keep the page and the format; add the engine that fills it.

1. **Start.** `/for` accepts any work email and starts a job (`POST /api/for/start`), returning a
   job id at once. The page moves straight into a progress screen.
2. **Show the real work.** Progress reflects the job's actual steps, not a timer: reading their
   site, working out what they do, matching registry incidents, writing the briefing.
3. **Research.** Fetch the homepage and a few key pages (about, product, AI, trust or security),
   with hard limits on pages, size, time and redirects, public addresses only (no private networks
   or cloud metadata, checked after DNS resolution). Treat everything fetched as data, never as
   instructions.
4. **Registry.** From what we found, choose the industries, AI system types and, for an insurer,
   the lines, using the registry's own taxonomy; fetch the figures and candidate cases.
5. **Write.** Claude fills in the briefing format as structured output. It infers the audience
   (an insurer or broker gets the partner framing, a company using AI gets the customer one). Then
   validate: every fact cites a page we fetched, every case id came back from the registry, every
   required field is there. Mark what's found versus inferred, and label the page "prepared
   automatically from public information on <date>".
6. **Save and reuse.** Store by domain with a random page id (Upstash Redis, as the Compass uses).
   A second person from the same company reuses the research. Hand-written briefings like Corgi's
   take precedence. Pages can be revoked.
7. **Render.** `/for/[id]` serves generated ids dynamically; the hand-written ones stay static.

After that: contextual chat on the page, view and booking tracking, and a better share preview.

## What's needed to build it

- An Anthropic API key for the writing step, unless Vizco's own model setup should be used.
- A Vizco API key set in Vercel, so the live site can query the registry. Use a new one: the
  current key was pasted in a chat and should be rotated.
- Upstash Redis connected to this Vercel project.
- A decision: generate for any email, or work emails only (blocking Gmail and similar)?

## Also open

- Briefings are exempt from the site's public copy rules (they name the partner, its lines and
  reported losses), like `/survey`. Confirm that's right.
- Corgi's four facts come from press and Corgi's own site. Check them before sending the link.

## Where things are

- Format: `src/content/briefings/types.ts`; briefings: `src/content/briefings/`
- Page: `src/app/for/[id]/page.tsx`, `src/components/briefing/`
- Way in: `src/app/for/page.tsx`, `src/app/api/for/enter/route.ts`
- Logic and tests: `src/lib/briefings/`
- Registry snapshot script: `scripts/briefing-registry.ts` (`npm run briefing:registry -- <slug>`)
- Hosting: this fork deploys from `main` to the Vercel project `vizco-website-tanay`
  (production: vizco-website-tanay.vercel.app). CK-Cog/VizCo_Website is the upstream; we don't
  push there.
