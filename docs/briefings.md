# Briefing pages: design

> **Read `docs/briefings-status.md` first.** It records where this stands and supersedes the
> choice of approach below: briefings should be generated for any domain, not only prepared by hand.

Approved in chat, 30 Nov 2026. First page: Corgi (Isaak, isaak@trycorgi.com), an insurer partner.
The same design has to work for any partner or customer, so nothing in it is specific to insurers.

## Why

Vizco wants a Giga-style personalized page, for partners only. A partner gets a page made for them
that shows we understand their business, grounds the pitch in real loss data, and makes booking a
call one click. It should be worth reading even if they never book.

"It just needs to work for customers": the partner's experience is the product. The machinery
behind it should be as small as it can be while still scaling to the next partners.

## Goals

- A private, persistent page per partner or customer at `/for/<id>`, where `<id>` is random and unguessable.
- A way in: `/for`, where someone enters their work email and lands on their page.
- Booking a call from anywhere on the page, and sending the page to colleagues.
- Content grounded in the Vizco AI Incident and Loss Registry and in cited public sources.
- Adding the next page, partner or customer, is a content change plus one script run, not a design job.
- Robust, stylish and impressive first; better research and personalization (the agent) come next,
  on top of the same content model.

## Non-goals (for now)

- Public self-serve generation for any visitor. That is the teardown's full engine; it can come
  later on top of the same page design.
- Live AI chat on the page.
- A database, logins or a CRM integration.
- View and click tracking. A later step, once there is somewhere to send it.

## Anti-goals

- AI-written text reaching a partner unreviewed.
- Invented incidents, figures or capabilities. Every figure resolves to a registry record or a
  cited source; illustrative content is labeled as illustrative.
- Implying an assessment, coverage opinion or endorsement that has not happened.
- Partner pages showing up in search, the sitemap, `llms.txt` or the site's navigation.

## Approaches considered

1. **Partner pages as reviewed content in the site (chosen).** Each partner is one typed file in
   the repo plus a registry snapshot. One page design renders every partner. No database, no live
   model, nothing to abuse, and the site's design is reused as is. Tradeoff: adding a partner needs
   a commit and a deploy, which is fine at partner volume.
2. **The teardown's full engine.** Database, live research pipeline, chat. Right for thousands of
   anonymous visitors; for hand-picked partners it is weeks of infrastructure, new paid services,
   and unreviewed AI text going to an insurer.
3. **A one-off page for Corgi.** Fastest today, but every partner after becomes a new design job.

## Design

### Content model

`src/content/briefings/` holds one file per page, typed by `src/content/briefings/types.ts`. The type
is audience-neutral: an insurer, a broker or a customer fills the same fields with different words.

- identity: name, audience (`partner` or `customer`), the email domains that unlock the page, the
  contact's first name, the date it was prepared, and a random page id;
- hero: headline and one line;
- "What we see": short cited facts about the partner's business (each with a source link);
- the registry slice that matters to them, as registry filters (insurance lines for an insurer;
  industries and AI systems for a customer), which drives the figures;
- the registry cases to feature, by registry id, each with a line on why it matters to them;
- "How we'd work together": their view of Vizco's five steps;
- the sample submission (below);
- questions they are likely to ask, with answers.

A registry snapshot sits beside each content file (`<slug>.registry.json`): headline figures for
their slice and the featured records, fetched by `scripts/briefing-registry.mjs` with a Vizco API
key. The page reads the snapshot, never the API, so pages render with no key on Vercel and only
change when someone reviews a new snapshot.

### Pages

- `/for/[id]`: the briefing. Server-rendered from the content file and snapshot, unknown ids
  404, `noindex`, not in the sitemap or `llms.txt`. Share preview says who it was prepared for.
  Sections: co-branded hero with "Talk to us" and "Send to your team"; what we see at their organization;
  the losses in their slice (figures, growth, featured cases); how we'd work together; the sample
  submission; questions; a closing call to action.
- `/for`: the way in. A work email field. A known domain goes to its page; anything else gets a
  polite "briefings are invite-only" with "Talk to us". `noindex`, not in the nav.
- `POST /api/for/enter`: looks the domain up on the server, so the list of pages and their ids
  never ship to the browser. It answers with the page address or "no briefing", nothing more.

### The sample submission

An interactive, deterministic walkthrough of Vizco at work on one illustrative case. For an insurer,
it is what their underwriter would receive for an AI startup; for a customer, the assessment of one
AI system like theirs. Either way it shows the system and what it can do, the tests run and what they found, the
controls, what is monitored during the policy, and the evidence pack. Stepped by the reader, no
model calls, and labeled throughout as a sample, not a real company.

### Booking and sharing

"Talk to us" opens the existing booking calendar (`BOOKING_URL`). "Send to your team" copies the
page address (or opens the share sheet on phones).

### Copy rules

The site's content rules are for its own public copy. Briefings are private pages for one
organization, like `/survey`, so they may name that organization and, for an insurer, the lines it
writes, and quote reported losses from the registry with their source. They still never show prices or
premiums, guarantees or competitor comparisons, and every claim is cited.

## Corgi

Corgi is a full-stack insurance company for startups, writing its own policies: Tech E&O with AI
liability (launched May 2026), cyber, media, D&O, EPL and general liability, quoted in minutes
from data such as SOC 2 reports and cloud setup. The page treats Corgi as an insurer partner. The
pitch: a SOC 2 report shows a company's security controls, not what its AI is allowed to do or
when that changes. Vizco's assessment, testing and monitoring are that missing evidence, and the
registry shows the losses already landing on the lines Corgi writes.

## Left to the builder

Copy, the registry cases to feature, the visual treatment within the existing design system, and
the exact page id.
