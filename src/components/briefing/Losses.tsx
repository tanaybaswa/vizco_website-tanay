import { ArrowUpRight } from "lucide-react";
import Reveal from "@/components/Reveal";
import { Block } from "@/components/ui";
import type { BriefingEntry } from "@/content/briefings";
import { count, money, registryDate } from "@/lib/briefings/format";
import type { RegistrySnapshot, SnapshotCase } from "@/lib/briefings/snapshot";

const TYPES: Record<string, string> = { incident: "Incident", legal_case: "Court decision", disclosure: "Disclosure", hazard: "Evaluation" };

/** Records by year, with the ones where an AI agent acted on its own drawn in the signal colour. */
function Years({ r }: { r: RegistrySnapshot }) {
  const years = r.slice.byYear;
  const max = Math.max(...years.map((y) => y.total), 1);
  const last = years[years.length - 1]?.year;
  return (
    <figure className="flex flex-col border border-line-dark bg-surface p-6 sm:p-8">
      <figcaption className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <span className="eyebrow text-cream-muted">Reported each year</span>
        <span className="flex items-center gap-5 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-subtle">
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-2.5 w-2.5 bg-cream/80" />
            All
          </span>
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-2.5 w-2.5 bg-signal" />
            An AI agent acted
          </span>
        </span>
      </figcaption>
      <ol className="mt-8 grid min-h-56 flex-1 grid-cols-[repeat(var(--n),minmax(0,1fr))] items-end gap-2 sm:min-h-64 sm:gap-3" style={{ ["--n" as string]: years.length }}>
        {years.map((y) => (
          <li key={y.year} className="flex h-full flex-col justify-end" aria-label={`${y.year}: ${y.total} reported, ${y.agentic} where an AI agent acted`}>
            <span className="mb-2 text-center font-mono text-[0.6875rem] text-cream">{y.total}</span>
            <span className="relative flex flex-col justify-end bg-cream/80" style={{ height: `${(y.total / max) * 100}%` }}>
              {y.agentic > 0 ? <span className="w-full bg-signal" style={{ height: `${(y.agentic / y.total) * 100}%` }} /> : null}
            </span>
            <span className="mt-2.5 text-center font-mono text-[0.6875rem] text-subtle">
              &apos;{String(y.year).slice(2)}
              {y.year === last ? " YTD" : null}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** The slice by insurance line: records, and how many state a loss. */
function Lines({ r }: { r: RegistrySnapshot }) {
  const max = Math.max(...r.slice.byLine.map((l) => l.n), 1);
  return (
    <div className="border border-line-dark bg-surface p-6 sm:p-8">
      <p className="eyebrow text-cream-muted">By line</p>
      <ul className="mt-6 space-y-5">
        {r.slice.byLine.map((l) => (
          <li key={l.key}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[0.9375rem] font-medium text-cream">{l.label}</span>
              <span className="font-mono text-[0.75rem] text-cream">{count(l.n)}</span>
            </div>
            <div className="mt-2 h-1.5 bg-line-dark">
              <div className="h-full bg-cream" style={{ width: `${Math.max((l.n / max) * 100, 1.5)}%` }} />
            </div>
            <p className="mt-1.5 text-[0.8125rem] text-subtle">
              {l.withLoss === 0
                ? "No loss stated yet"
                : l.withLoss === 1
                  ? `1 states a loss: ${money(l.usd)}`
                  : `${l.withLoss} state a loss${l.medianUsd ? `, median ${money(l.medianUsd)}` : ""}`}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CaseCard({ c, why, i }: { c: SnapshotCase; why: string; i: number }) {
  return (
    <Reveal as="article" delay={(i % 2) * 80} className="flex flex-col bg-surface p-7 sm:p-8">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-subtle">
        <span>{registryDate(c.date)}</span>
        <span aria-hidden>&middot;</span>
        <span>{TYPES[c.recordType] ?? c.recordType}</span>
        {c.agentic ? (
          <>
            <span aria-hidden>&middot;</span>
            <span className="flex items-center gap-1.5 text-cream">
              <span aria-hidden className="h-1.5 w-1.5 bg-signal" />
              AI agent
            </span>
          </>
        ) : null}
      </p>
      <h3 className="font-display mt-5 text-[1.3125rem] leading-[1.2] tracking-[-0.025em] text-cream">{c.title}</h3>
      <p className="mt-4 text-[0.9375rem] leading-relaxed text-cream-muted">{why}</p>
      <div className="mt-auto pt-7">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line-dark pt-5">
          <div>
            {c.loss ? (
              <>
                <p className="font-display text-[1.75rem] leading-none tracking-[-0.035em] text-cream">{money(c.loss.usd)}</p>
                <p className="mt-1.5 text-[0.75rem] text-subtle">{c.loss.kind}, as reported</p>
              </>
            ) : (
              <p className="text-[0.8125rem] text-subtle">No loss stated</p>
            )}
          </div>
          <ul className="flex flex-wrap justify-end gap-1.5">
            {c.lines.map((l) => (
              <li key={l.key} title={`Why: ${l.why}`} className="border border-line-strong px-2 py-1 font-mono text-[0.625rem] uppercase tracking-[0.08em] text-cream">
                {l.label}
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-[0.6875rem] text-subtle">
          {c.report ? (
            <a href={c.report.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline decoration-1 underline-offset-2 hover:text-cream">
              {c.report.publisher}
              <ArrowUpRight aria-hidden className="h-3 w-3" />
            </a>
          ) : (
            <span />
          )}
          <span className="break-all">{c.id}</span>
        </p>
      </div>
    </Reveal>
  );
}

/** The registry slice that matters to them: by year, by line, the featured cases, and the fine print. */
export default function Losses({ entry }: { entry: BriefingEntry }) {
  const { briefing: b, registry: r } = entry;
  const credited = r.cases.filter((c) => c.credit);

  return (
    <Block id="losses" number="02" label="The losses" title={b.registry.title} sub={b.registry.sub}>
      <Reveal className="mt-12 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Years r={r} />
        <Lines r={r} />
      </Reveal>

      <p className="eyebrow mt-16 text-cream-muted">Cases we&apos;d bring to the table</p>
      <div className="mt-6 grid gap-px border border-line-dark bg-line-dark md:grid-cols-2">
        {b.registry.cases.map((fc, i) => {
          const c = r.cases.find((x) => x.id === fc.id);
          return c ? <CaseCard key={c.id} c={c} why={fc.why} i={i} /> : null;
        })}
      </div>

      <div className="mt-8 max-w-3xl space-y-3 text-[0.8125rem] leading-relaxed text-subtle">
        <p>
          Reported, not modelled: a loss is a figure a source states. The lines are where a claim would usually go, Vizco&apos;s first
          view, not a coverage decision. Counts rise with reporting as well as with incidents. Vizco AI Incident and Loss Registry, build{" "}
          <span className="font-mono">{r.build.version}</span>, {count(r.build.records)} records.
        </p>
        {credited.length ? (
          <details>
            <summary className="cursor-pointer list-none underline decoration-1 underline-offset-2 hover:text-cream">Record credits</summary>
            <ul className="mt-3 space-y-2 break-words">
              {credited.map((c) => (
                <li key={c.id}>
                  <span className="font-mono">{c.id}</span>: {c.credit!.attribution}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
    </Block>
  );
}
