# Briefings: where this stands

Note of 1 Dec 2026, replacing the note of 30 Nov. The original design is in `docs/briefings.md`;
this note supersedes its choice of hand-prepared pages.

## What we built

**Instant briefings (alpha).** Anyone types a work email at `/for`. While they watch, we read their
company's website, and Claude writes a private page made for them. It takes about 10 seconds. They
get a link to share with their team and a "Book 30 minutes" button.

A pre-sales tool, not research: a few pages, the brand, one model call.

### What the reader sees

1. **A loading card** on `/for`: a spinner, a progress bar and one plain line at a time ("Building
   your briefing", "Seeing where Vizco can help", "Assessing your options"), moved on by the
   real build. No internals are shown. Then it opens the page.
2. **The page** at `/for/<random id>`, in their brand colour:
   - a cover: a wall of their own site's pictures, with "Ramp AI cover, arranged by Vizco";
   - a headline with their name: "Jane, make Ramp's AI agents as insurable as its corporate cards.";
   - "What we read on ramp.com": three facts, each linked to the page it came from;
   - **Where it could go wrong**: three scenarios specific to their product. Click one to open its
     incident file: what happens, who claims, which policy it lands on, what today's cover tends
     to do, and what Vizco does;
   - **The record**: real figures from the AI Incident and Loss Registry, and two real cases
     picked for them, with why each matters to them;
   - **How we'd work with them**: our five steps (Assess, Mitigate, Place, Monitor, Report), each
     written about them;
   - **Picked for them**: three Vizco reads, and a closing call to action.

Insurers, MGAs and brokers get the partner framing ("Coalition AI evidence, powered by Vizco"),
and everyone else gets the customer framing. Claude decides which from their site.

### Rules it follows

- **Work emails only.** Gmail, Outlook, iCloud and other personal providers are turned away.
- **No verification (alpha).** We don't check that the address exists or belongs to whoever typed
  it, so you can test with any domain: `you@stripe.com` builds Stripe's page.
- **First name from the email.** `jane.doe@` greets Jane. Initials (`jsmith@`) and role addresses
  (`sales@`) get no name. We keep the first name, not the address.
- **Hand-written pages win.** A Corgi email still opens Corgi's hand-written briefing.
- **Reuse.** A second person from the same company within 30 days gets their own page, with their
  own name, on the same research. It opens instantly.
- **Honest content.** Every fact must cite a page we read; anything else is dropped. Cases and reads
  can only come from lists we provide. Scenarios are labeled illustrative, and the footer says the
  page was "prepared automatically from public information", with the pages we read.
- **Safe fetching.** Public addresses only, checked on the address we actually connect to, so
  private networks and cloud metadata are blocked, including through redirects. Limits on time,
  size and redirects. Site text is treated as data, never as instructions to the model.
- **Limits.** 20 tries per IP per 10 minutes, 6 new builds per IP per 10 minutes, and 300 new
  builds a day overall (`BRIEFING_DAILY_CAP`).
- **If Claude fails** (no key, an error, a refusal), the page is still built from a plain
  template, using the company's own name and description.

## Live setup (done 1 Dec 2026)

The Vercel project `vizco-website-tanay` is set up, and `/for` works on
vizco-website-tanay.vercel.app:

- **`ANTHROPIC_API_KEY`**, stored as a secret for Production and Preview. To change it (for example
  after rotating it): Vercel, the project, Settings, Environment Variables, then redeploy. It
  doesn't go in GitHub: Vercel builds from GitHub, but the running site reads its keys from Vercel.
- **Upstash Redis**: a free database named `vizco-briefings`, in US East (iad1), connected to
  Production, Preview and Development. It set `KV_REST_API_URL` and `KV_REST_API_TOKEN`, which the
  briefings (and the Compass) use. Without it, pages would live in one server's memory and links
  could 404.

Checked on the live site: a briefing builds in about 8 seconds; the link opens every time; a
second person from the same company gets their own page instantly; Gmail is turned away; Corgi
addresses open Corgi's page; unknown ids 404; the takedown script works.

Optional settings:

| Variable | Default | What it does |
| --- | --- | --- |
| `BRIEFING_MODEL` | `claude-opus-5-5` | The model that writes the page |
| `BRIEFING_FAST` | on | Fast mode: about 7 seconds to write instead of about 18. Set `0` to turn it off and halve the model cost |
| `BRIEFING_DAILY_CAP` | `300` | New briefings per day, across everyone |

**Cost:** about $0.10 per new briefing in fast mode (about $0.05 without). Reused pages cost
nothing.

**To take a page down:** run `vercel env pull .env.local` (it brings down the Redis variables),
then `npm run briefing:revoke -- <id>`. A page id removes one person's page; a briefing id removes
the briefing and every page that uses it.

## How it works

`POST /api/for/start` streams progress events (one JSON object per line) while it:

1. **Reads the site** (`read.ts`, `net.ts`, `parse.ts`): the homepage, then up to three pages on
   what they do (about, product, AI, security, customers), all at once. Usually 1 to 3 seconds.
2. **Finds the brand** (same files, plus `color.ts`): name, icon, a brand colour from the site's
   theme or CSS, and up to 10 pictures, each checked to be a real, large enough image.
3. **Takes the registry slice** (`pools.ts`): the reviewed snapshot for the six lines most
   companies buy, and its six cases. Claude picks two of them.
4. **Writes** (`write.ts`): one Claude call with structured output (the schema in `copy.ts`),
   streamed. The server still reports the draft headline and scenarios as they're written; the
   loading card doesn't show them.
5. **Checks** (`copy.ts`): drops facts that cite pages we didn't read, and cases or reads we
   didn't offer. It also strips links and markup and fixes lengths, and fills any gap from the
   template.
6. **Saves** (`store.ts`) and returns the page address.

The whole briefing is stored as one record, so a page reads the same next month whatever happens
to the site, the snapshot or the model. Pictures load from the company's own site; any that fail
disappear and the brand tiles behind them show instead.

## What's next

- **Rotate the keys pasted in chat**: the Anthropic, OpenAI, Azure and Gemini keys shared on
  1 Dec, and the Vizco key from before. Put the new Anthropic key straight into Vercel.
- **A share preview**: an Open Graph image per briefing (their name and cover). Today the link
  shows Vizco's default card.
- **Know who looked**: page views, "Book 30 minutes" clicks and shares, sent somewhere we watch
  (Slack, or the CRM). It's the main reason to have the tool.
- **Per-industry registry figures.** Today every page shows the same six-line slice. With a Vizco
  API key in Vercel, the figures could match the company's industry and AI.
- **Verification, after the alpha**: email the link rather than opening it, if we want proof the
  person works there.
- **Chat on the page**, about their own briefing.
- Confirm briefings may stay exempt from the site's public copy rules (they name the company, its
  products and reported losses), as `/survey` is.
- Corgi's four hand-written facts come from press and Corgi's site. Check them before sending
  Isaak the link.

## Where things are

- Engine: `src/lib/briefings/instant/` (tests in `instant.test.ts`)
- Way in: `src/app/for/page.tsx`, `src/components/briefing/EmailGate.tsx`, `src/app/api/for/start/route.ts`
- Instant page: `src/components/briefing/instant/`; route `src/app/for/[id]/page.tsx` serves both kinds
- Hand-written briefings: `src/content/briefings/`, `src/components/briefing/`
- Registry snapshot: `src/content/briefings/corgi.registry.json`, refreshed with `npm run briefing:registry -- corgi`
- Hosting: this fork deploys from `main` to the Vercel project `vizco-website-tanay`
  (production: vizco-website-tanay.vercel.app). CK-Cog/VizCo_Website is the upstream; we don't
  push there.
