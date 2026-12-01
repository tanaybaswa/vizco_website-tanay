import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Reveal from "@/components/Reveal";
import Wordmark from "@/components/Wordmark";
import ShareButton from "@/components/briefing/ShareButton";
import { Block, Button, Container, Label, SwapArrow } from "@/components/ui";
import { BOOKING_URL } from "@/content/site";
import { count, longDate, money, registryDate } from "@/lib/briefings/format";
import { growth } from "@/lib/briefings/snapshot";
import { personalize } from "@/lib/briefings/instant/copy";
import { brandPalette } from "@/lib/briefings/instant/color";
import type { InstantBriefing } from "@/lib/briefings/instant/types";
import Cover, { BrandIcon } from "./Cover";
import Scenarios from "./Scenarios";

const STEPS = ["Assess", "Mitigate", "Place", "Monitor", "Report"];
const TYPES: Record<string, string> = { incident: "Incident", legal_case: "Court decision", disclosure: "Disclosure", hazard: "Evaluation" };

/** "https://ramp.com/products/" → "ramp.com/products" */
const shortUrl = (u: string) => {
  const x = new URL(u);
  return `${x.hostname.replace(/^www\./, "")}${x.pathname === "/" ? "" : x.pathname.replace(/\/$/, "")}`;
};

function Book({ size = "lg", tone = "light" }: { size?: "md" | "lg"; tone?: "light" | "dark" }) {
  if (tone === "dark") {
    return (
      <a
        href={BOOKING_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="group relative inline-flex h-[3.25rem] items-center gap-2.5 overflow-hidden whitespace-nowrap bg-white px-7 text-base font-medium tracking-[-0.012em] text-[#0a0a0a] transition-colors hover:bg-white/85"
      >
        Book 30 minutes
        <SwapArrow />
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100" style={{ background: "var(--brand)" }} />
      </a>
    );
  }
  return (
    <Button href={BOOKING_URL} external size={size}>
      Book 30 minutes
    </Button>
  );
}

/** An instant briefing: one page made in seconds for one company, from its own website. */
export default function InstantBriefingView({ b, first }: { b: InstantBriefing; first: string | null }) {
  const c = b.copy;
  const name = b.brand.name;
  const pal = brandPalette(b.brand.color);
  const vars = { "--brand": pal.mark, "--brand-on": pal.on, "--brand-soft": pal.soft } as CSSProperties;
  const title = `Vizco × ${name}${first ? `, for ${first}` : ""}`;
  const partner = c.audience === "partner";
  const headline = personalize(c.headline, first, name);
  const host = new URL(b.home).hostname.replace(/^www\./, "");
  const recent = b.registry.byYear.filter((y) => y.year >= 2024);
  const agents = growth(recent, "agentic");

  return (
    <main style={vars}>
      {/* Cover and opening */}
      <section className="relative isolate">
        <Container className="pb-20 pt-8 sm:pb-24 sm:pt-12">
          <div className="anim-in flex flex-wrap items-center gap-x-5 gap-y-3">
            <span className="flex items-center gap-3.5">
              <Wordmark href={null} />
              <span aria-hidden className="text-lg font-light text-subtle">
                &times;
              </span>
              <span className="flex items-center gap-2.5">
                <BrandIcon b={b} className="h-7 w-7 rounded-md border border-line-dark text-[1rem]" />
                <span className="font-display text-[1.5rem] leading-none tracking-[-0.035em] text-cream">{name}</span>
              </span>
            </span>
            <span aria-hidden className="hidden h-5 w-px bg-line-strong sm:block" />
            <span className="eyebrow text-subtle">Private briefing · Alpha</span>
          </div>

          <div className="anim-in mt-8 sm:mt-10" style={{ animationDelay: "80ms" }}>
            <Cover b={b} first={first} />
          </div>

          <div className="mt-14 grid gap-14 lg:mt-20 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-16">
            <div>
              <Label live className="anim-in">
                Prepared for {first ? `${first} at ${name}` : `the ${name} team`} &middot; {longDate(b.prepared)}
              </Label>
              <h1
                className={`font-display anim-in mt-7 text-balance text-cream ${headline.length > 52 ? "t-h2 max-w-[17em]" : "t-h1 max-w-[14em]"}`}
                style={{ animationDelay: "60ms" }}
              >
                {headline}
              </h1>
              <p className="t-lead anim-in mt-8 max-w-[36rem] text-pretty text-cream-muted" style={{ animationDelay: "140ms" }}>
                {c.sub}
              </p>
              <div className="anim-in mt-10 flex flex-wrap items-center gap-3" style={{ animationDelay: "220ms" }}>
                <Book />
                <ShareButton title={title} />
              </div>
            </div>

            <aside className="anim-in self-end border-t border-cream" style={{ animationDelay: "300ms" }} aria-label={`What we read on ${host}`}>
              <p className="eyebrow pt-5 text-cream-muted">What we read on {host}</p>
              <ol className="mt-3">
                {c.seen.map((s, i) => (
                  <li key={s.text} className="grid grid-cols-[2.25rem_1fr] gap-x-3 border-b border-line-dark py-5">
                    <span className="pt-0.5 font-mono text-[0.6875rem] text-subtle">{String(i + 1).padStart(2, "0")}</span>
                    <span>
                      <span className="block text-[0.9375rem] leading-relaxed text-cream">{s.text}</span>
                      <a
                        href={s.source}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="mt-1.5 inline-flex items-center gap-1 break-all font-mono text-[0.6875rem] text-cream-muted underline decoration-1 underline-offset-2 hover:text-cream"
                      >
                        {shortUrl(s.source)}
                        <ArrowUpRight aria-hidden className="h-3 w-3 shrink-0" />
                      </a>
                    </span>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        </Container>
      </section>

      {/* Where it could go wrong */}
      <Block
        id="scenarios"
        number="01"
        label="Where it could go wrong"
        title={partner ? `Where AI losses could land on ${name}'s book.` : `Where ${name}'s AI could turn into a claim.`}
        sub={`${c.what} Three ways ${c.ai} could cause a loss, and what today's insurance tends to do about it.`}
      >
        <Scenarios scenarios={c.scenarios} company={name} />
      </Block>

      {/* The record */}
      <section id="record" className="border-y border-line-dark bg-surface">
        <Container className="py-20 sm:py-28">
          <Reveal className="max-w-3xl">
            <Label number="02">The record</Label>
            <h2 className="font-display t-h2 mt-7 text-balance text-cream">Not hypothetical. Already in the registry.</h2>
            <p className="t-lead mt-6 text-pretty text-cream-muted">
              From the Vizco AI Incident and Loss Registry: publicly reported AI incidents and court decisions, each placed where a claim would
              usually go.
            </p>
          </Reveal>
          <Reveal className="mt-14 grid border-t border-line-dark sm:grid-cols-3">
            <div className="border-b border-line-dark py-8 sm:border-b-0 sm:border-r sm:pr-8">
              <p className="font-display text-[3.5rem] leading-[0.9] tracking-[-0.05em] text-cream sm:text-[4.25rem]">{count(b.registry.records)}</p>
              <p className="mt-4 max-w-[19rem] text-[0.9375rem] leading-snug text-cream-muted">
                reported incidents and court decisions on the policies most companies like {name} carry: {b.registry.label}.
              </p>
            </div>
            {agents ? (
              <div className="border-b border-line-dark py-8 sm:border-b-0 sm:border-r sm:px-8">
                <p className="font-display text-[3.5rem] leading-[0.9] tracking-[-0.05em] text-cream sm:text-[4.25rem]">
                  {agents.times ? `${agents.times}x` : agents.to.n}
                </p>
                <p className="mt-4 max-w-[19rem] text-[0.9375rem] leading-snug text-cream-muted">
                  as many where an AI agent acted on its own: {agents.from.n} in {agents.from.year}, {agents.to.n} in {agents.to.year} to date.
                </p>
              </div>
            ) : null}
            <div className="py-8 sm:pl-8">
              <p className="font-display text-[3.5rem] leading-[0.9] tracking-[-0.05em] text-cream sm:text-[4.25rem]">{count(b.registry.of)}</p>
              <p className="mt-4 max-w-[19rem] text-[0.9375rem] leading-snug text-cream-muted">
                records in the registry, build <span className="font-mono text-[0.8125rem]">{b.registry.build.version.split("+")[0]}</span>.
              </p>
            </div>
          </Reveal>

          <p className="eyebrow mt-16 text-cream-muted">Two cases we&apos;d bring to {name}</p>
          <div className="mt-6 grid gap-px border border-line-dark bg-line-dark md:grid-cols-2">
            {b.cases.map((x, i) => (
              <Reveal as="article" key={x.id} delay={i * 80} className="flex flex-col bg-ink p-7 sm:p-8">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-subtle">
                  <span>{registryDate(x.date)}</span>
                  <span aria-hidden>&middot;</span>
                  <span>{TYPES[x.recordType] ?? x.recordType}</span>
                  {x.agentic ? (
                    <>
                      <span aria-hidden>&middot;</span>
                      <span className="flex items-center gap-1.5 text-cream">
                        <span aria-hidden className="h-1.5 w-1.5 bg-signal" />
                        AI agent
                      </span>
                    </>
                  ) : null}
                </p>
                <h3 className="font-display mt-5 text-[1.3125rem] leading-[1.2] tracking-[-0.025em] text-cream">{x.title}</h3>
                <p className="mt-4 text-[0.9375rem] leading-relaxed text-cream-muted">
                  <span className="font-medium text-cream">For {name}: </span>
                  {x.why}
                </p>
                <div className="mt-auto pt-7">
                <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line-dark pt-5">
                  {x.loss ? (
                    <p>
                      <span className="font-display block text-[1.75rem] leading-none tracking-[-0.035em] text-cream">{money(x.loss.usd)}</span>
                      <span className="mt-1.5 block text-[0.75rem] text-subtle">{x.loss.kind}, as reported</span>
                    </p>
                  ) : (
                    <p className="text-[0.8125rem] text-subtle">No loss stated</p>
                  )}
                  {x.report ? (
                    <a
                      href={x.report.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[0.6875rem] text-subtle underline decoration-1 underline-offset-2 hover:text-cream"
                    >
                      {x.report.publisher}
                      <ArrowUpRight aria-hidden className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* Working together */}
      <Block id="together" number="03" label="Working together" title={`How we'd work with ${name}.`}>
        <ol className="mt-12 border-t border-line-dark">
          {c.steps.map((s, i) => (
            <Reveal
              as="li"
              key={STEPS[i]}
              delay={i * 60}
              className="group relative grid gap-x-6 gap-y-2 border-b border-line-dark py-6 sm:grid-cols-[2.5rem_9rem_1fr] sm:py-7"
            >
              <span aria-hidden className="absolute left-0 top-0 h-px w-0 transition-[width] duration-500 group-hover:w-full" style={{ background: "var(--brand)" }} />
              <span className="hidden pt-1.5 font-mono text-[0.6875rem] text-subtle sm:block">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-display text-[1.375rem] leading-tight tracking-[-0.03em] text-cream">{STEPS[i]}</span>
              <span className="max-w-[40rem] text-base leading-relaxed text-cream-muted sm:text-[1.0625rem]">{s}</span>
            </Reveal>
          ))}
        </ol>
      </Block>

      {/* Read next */}
      <Block id="read" number="04" label="Read next" title={`Picked for ${name}.`}>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {b.reads.map((r, i) => (
            <Reveal key={r.slug} delay={i * 80}>
              <Link href={r.href} className="group block">
                <span className="relative flex aspect-[16/10] flex-col justify-between overflow-hidden bg-[#0a0a0a] p-5 text-white">
                  <span aria-hidden className="grid-texture absolute inset-0" />
                  <span className="relative flex items-center justify-between gap-3 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-white/55">
                    <span>Vizco × {name}</span>
                    <span>{String(i + 1).padStart(2, "0")}</span>
                  </span>
                  <span className="font-display relative text-[2rem] leading-[0.95] tracking-[-0.045em] transition-transform duration-500 group-hover:translate-x-1 sm:text-[2.25rem]">
                    {r.tag}
                  </span>
                  <span aria-hidden className="absolute bottom-0 left-0 h-[3px] w-1/3 transition-[width] duration-500 group-hover:w-full" style={{ background: "var(--brand)" }} />
                </span>
                <span className="font-display mt-5 block text-[1.3125rem] leading-[1.2] tracking-[-0.025em] text-cream group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
                  {r.title}
                </span>
                <span className="mt-2.5 block text-[0.9375rem] leading-relaxed text-cream-muted">{r.why}</span>
              </Link>
            </Reveal>
          ))}
        </div>
      </Block>

      {/* Close */}
      <section className="relative overflow-hidden bg-[#0a0a0a] py-20 text-white sm:py-28">
        <div aria-hidden className="grid-texture pointer-events-none absolute inset-0" />
        <Container className="relative">
          <Reveal className="grid gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
            <div>
              <p className="eyebrow flex items-center gap-3 text-white/55">
                <span aria-hidden className="h-2 w-2" style={{ background: "var(--brand)" }} />
                Next
              </p>
              <h2 className="font-display t-h2 mt-7 max-w-3xl text-balance">{c.close}</h2>
              <p className="t-lead mt-6 max-w-2xl text-pretty text-white/65">
                Thirty minutes with Vizco. We&apos;ll show where {name}&apos;s cover stops for AI, and what it would take to close the gap.
              </p>
              <div className="mt-10 flex flex-wrap gap-3">
                <Book tone="dark" />
                <ShareButton title={title} tone="dark" className="!border-white/30 !text-white hover:!border-white" />
              </div>
            </div>
            <ul className="border-t border-white/15 text-[0.9375rem] leading-relaxed">
              <li className="border-b border-white/15 py-4 text-white/85">
                <span className="text-white">Assess, test and monitor,</span> then cover written for {name}&apos;s AI.
              </li>
              <li className="border-b border-white/15 py-4 text-white/85">
                <span className="text-white">Grounded in the record:</span> {count(b.registry.of)} reported AI incidents and court decisions.
              </li>
              <li className="border-b border-white/15 py-4 text-white/85">
                <span className="text-white">No commitment.</span> Bring what you have; we&apos;ll bring the evidence.
              </li>
            </ul>
          </Reveal>
        </Container>
      </section>

      {/* How this page was made */}
      <Container className="py-10">
        <div className="max-w-3xl space-y-2 text-[0.8125rem] leading-relaxed text-subtle">
          <p>
            Prepared automatically for {name} from its public website on {longDate(b.prepared)}. Scenarios are illustrative, not an assessment
            of {name}; nothing here is a coverage opinion. Figures from the Vizco AI Incident and Loss Registry, build{" "}
            <span className="font-mono">{b.registry.build.version}</span>. Alpha.
          </p>
          <details>
            <summary className="cursor-pointer list-none underline decoration-1 underline-offset-2 hover:text-cream">The pages we read</summary>
            <ul className="mt-2 space-y-1">
              {b.pages.map((p) => (
                <li key={p.url}>
                  <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all font-mono underline decoration-1 underline-offset-2 hover:text-cream">
                    {shortUrl(p.url)}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </Container>
    </main>
  );
}
