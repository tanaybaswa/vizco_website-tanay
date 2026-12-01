import Wordmark from "@/components/Wordmark";
import { Button, Container, Label } from "@/components/ui";
import ShareButton from "@/components/briefing/ShareButton";
import type { BriefingEntry } from "@/content/briefings";
import { BOOKING_URL } from "@/content/site";
import { count, longDate } from "@/lib/briefings/format";
import { growth } from "@/lib/briefings/snapshot";

export const SECTIONS = [
  { id: "seen", label: "What we see" },
  { id: "losses", label: "The losses" },
  { id: "together", label: "Working together" },
  { id: "sample", label: "A sample submission" },
  { id: "questions", label: "Questions" },
];

/**
 * The briefing's opening: the co-branded lockup, who it was prepared for, the headline and both
 * actions, beside a cover sheet with the slice's headline figures and the contents.
 */
export default function BriefingHero({ entry }: { entry: BriefingEntry }) {
  const { briefing: b, registry: r } = entry;
  const recent = r.slice.byYear.filter((y) => y.year >= 2024);
  const agents = growth(recent, "agentic");
  const reports = growth(recent, "total");
  const forWhom = b.contact ? `${b.contact} and the ${b.org.name} team` : `the ${b.org.name} team`;

  return (
    <section className="relative isolate">
      <Container className="pb-20 pt-8 sm:pb-24 sm:pt-12 lg:pb-28 lg:pt-14">
        <div className="anim-in flex flex-wrap items-center gap-x-5 gap-y-3">
          <span className="flex items-center gap-3.5">
            <Wordmark href={null} />
            <span aria-hidden className="text-lg font-light text-subtle">
              &times;
            </span>
            <span className="font-display text-[1.5rem] leading-none tracking-[-0.035em] text-cream">{b.org.name}</span>
          </span>
          <span aria-hidden className="hidden h-5 w-px bg-line-strong sm:block" />
          <span className="eyebrow text-subtle">Private briefing</span>
        </div>

        <div className="mt-12 grid gap-14 sm:mt-16 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <div>
            <Label live className="anim-in">
              Prepared for {forWhom} &middot; {longDate(b.prepared)}
            </Label>
            <h1
              className="wipe font-display t-h1 anim-in mt-7 max-w-[13em] text-balance text-cream [&_.block-mark]:inline-block [&_.block-mark]:leading-[1.08]"
              style={{ animationDelay: "60ms" }}
            >
              {b.hero.headline} <span className="block-mark">{b.hero.mark}</span>
            </h1>
            <p className="t-lead anim-in mt-8 max-w-[36rem] text-pretty text-cream-muted" style={{ animationDelay: "140ms" }}>
              {b.hero.sub}
            </p>
            <div className="anim-in mt-10 flex flex-wrap items-center gap-3" style={{ animationDelay: "220ms" }}>
              <Button href={BOOKING_URL} external size="lg">
                Talk to us
              </Button>
              <ShareButton title={`Vizco × ${b.org.name}: a private briefing`} />
            </div>
          </div>

          <aside
            className="anim-in relative border border-line-dark bg-surface p-7 shadow-[var(--shadow-paper)] sm:p-8"
            style={{ animationDelay: "300ms" }}
            aria-label="This briefing at a glance"
          >
            <div className="flex items-center justify-between gap-4">
              <p className="eyebrow text-cream-muted">From the registry</p>
              <p className="font-mono text-[0.6875rem] text-subtle">{r.build.version.split("+")[0]}</p>
            </div>
            <p className="font-display mt-6 text-[3.75rem] leading-[0.9] tracking-[-0.045em] text-cream sm:text-[4.5rem]">{count(r.slice.records)}</p>
            <p className="mt-3 max-w-[22rem] text-[0.9375rem] leading-snug text-cream-muted">
              reported AI incidents and court decisions on {b.registry.sliceLabel}, of {count(r.slice.of)} in the registry
            </p>
            <dl className="mt-7 grid grid-cols-2 border-t border-line-dark">
              {agents ? (
                <div className="border-r border-line-dark py-5 pr-4">
                  <dt className="font-display text-[1.75rem] leading-none tracking-[-0.035em] text-cream">
                    {agents.to.n}
                    <span className="ml-1.5 align-middle font-mono text-[0.6875rem] tracking-normal text-signal">
                      {agents.times ? `${agents.times}x` : null}
                    </span>
                  </dt>
                  <dd className="mt-2 text-[0.8125rem] leading-snug text-cream-muted">
                    where an AI agent acted on its own, {agents.to.year} to date ({agents.from.n} in {agents.from.year})
                  </dd>
                </div>
              ) : null}
              {reports ? (
                <div className="py-5 pl-4">
                  <dt className="font-display text-[1.75rem] leading-none tracking-[-0.035em] text-cream">
                    {reports.to.n}
                    <span className="ml-1.5 align-middle font-mono text-[0.6875rem] tracking-normal text-signal">
                      {reports.times ? `${reports.times}x` : null}
                    </span>
                  </dt>
                  <dd className="mt-2 text-[0.8125rem] leading-snug text-cream-muted">
                    reported in {reports.to.year} to date ({reports.from.n} in {reports.from.year})
                  </dd>
                </div>
              ) : null}
            </dl>
            <ol className="border-t border-line-dark pt-5">
              {SECTIONS.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="group flex items-center gap-4 py-1.5 text-[0.9375rem] text-cream-muted transition-colors hover:text-cream"
                  >
                    <span className="w-5 font-mono text-[0.6875rem] text-subtle">{String(i + 1).padStart(2, "0")}</span>
                    <span className="flex-1">{s.label}</span>
                    <span aria-hidden className="h-px w-0 bg-cream transition-[width] duration-300 group-hover:w-6" />
                  </a>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </Container>
    </section>
  );
}
