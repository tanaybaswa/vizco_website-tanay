"use client";

import { useEffect, useRef, useState } from "react";
import { COVER, LINES, type Scenario } from "@/lib/briefings/instant/copy";

const TONE: Record<Scenario["cover"], string> = {
  silent: "border-[#b5791c]/50 bg-[#b5791c]/15 text-[#f3c77a]",
  excluded: "border-[#ff5a1f]/50 bg-[#ff5a1f]/15 text-[#ffb08f]",
  unclear: "border-white/25 bg-white/10 text-white/80",
};

/**
 * Three ways the company's AI could cost it, and an incident file for the one picked: what
 * happens, who claims, where it lands, what today's cover tends to do, and what Vizco does.
 * On wide screens it steps through on its own until the reader picks one.
 */
export default function Scenarios({ scenarios, company }: { scenarios: Scenario[]; company: string }) {
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  const hovering = useRef(false);

  useEffect(() => {
    // Only beside the list (wide screens), where the change is in view, and never with reduced motion
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(min-width: 1024px)").matches) {
      setAuto(false);
      return;
    }
    const t = window.setInterval(() => {
      if (!hovering.current) setAt((i) => (i + 1) % scenarios.length);
    }, 9000);
    return () => window.clearInterval(t);
  }, [auto, scenarios.length]);

  const s = scenarios[at];
  const rows: { label: string; body: React.ReactNode }[] = [
    { label: "What happens", body: s.what },
    { label: "Who claims", body: s.who },
    {
      label: "Where it lands",
      body: (
        <span className="inline-flex items-center gap-2 border px-2.5 py-1 font-mono text-[0.6875rem] uppercase tracking-[0.1em]" style={{ borderColor: "var(--brand)", color: "#fff" }}>
          <span aria-hidden className="h-1.5 w-1.5" style={{ background: "var(--brand)" }} />
          {LINES[s.line]}
        </span>
      ),
    },
    {
      label: "Cover today",
      body: (
        <>
          <span className={`mr-2.5 inline-flex border px-2 py-0.5 font-mono text-[0.6875rem] uppercase tracking-[0.1em] ${TONE[s.cover]}`}>{COVER[s.cover]}</span>
          {s.why}
        </>
      ),
    },
    { label: "What Vizco does", body: s.vizco },
  ];

  return (
    <div
      className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12"
      onMouseEnter={() => (hovering.current = true)}
      onMouseLeave={() => (hovering.current = false)}
    >
      <ol className="self-start border-t border-line-dark" role="tablist" aria-label={`Ways ${company}'s AI could cause a loss`}>
        {scenarios.map((x, i) => {
          const on = i === at;
          return (
            <li key={x.title} className="border-b border-line-dark">
              <button
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="incident-file"
                onClick={() => {
                  setAt(i);
                  setAuto(false);
                }}
                className="group grid w-full grid-cols-[2.25rem_1fr] gap-x-3 py-6 text-left"
              >
                <span className="pt-1 font-mono text-[0.6875rem] text-subtle">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <span className="flex items-start gap-3">
                    <span aria-hidden className={`mt-[0.55em] h-2 w-2 shrink-0 transition-colors ${on ? "" : "bg-line-strong"}`} style={on ? { background: "var(--brand)" } : undefined} />
                    <span className={`text-[1.1875rem] leading-snug tracking-[-0.02em] transition-colors sm:text-xl ${on ? "text-cream" : "text-cream-muted group-hover:text-cream"}`}>{x.title}</span>
                  </span>
                  <span className={`mt-2 block pl-5 text-[0.875rem] leading-snug transition-colors ${on ? "text-cream-muted" : "text-subtle"}`}>{x.who}</span>
                  {on && auto ? (
                    <span aria-hidden className="ml-5 mt-4 block h-px bg-line-dark">
                      <span key={at} className="block h-px origin-left animate-[scenario-timer_9s_linear_both]" style={{ background: "var(--brand)" }} />
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div id="incident-file" role="tabpanel" aria-live="polite" className="relative overflow-hidden bg-[#0a0a0a] text-white shadow-[var(--shadow-lift)]">
        <div aria-hidden className="grid-texture pointer-events-none absolute inset-0 opacity-70" />
        <div className="relative flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4 sm:px-8">
          <p className="font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-white/80">
            {company} · Incident file {String(at + 1).padStart(2, "0")}
          </p>
          <p className="font-mono text-[0.625rem] uppercase tracking-[0.12em] text-white/45">Illustrative</p>
        </div>
        <div key={at} className="relative px-6 pb-8 pt-6 sm:px-8">
          <p className="file-row font-display text-[1.5rem] leading-[1.15] tracking-[-0.03em] sm:text-[1.75rem]">{s.title}</p>
          <dl className="mt-6">
            {rows.map((r, i) => (
              <div key={r.label} className="file-row grid gap-1.5 border-t border-white/10 py-4 sm:grid-cols-[8.5rem_1fr] sm:gap-4" style={{ ["--d" as string]: `${120 + i * 110}ms` }}>
                <dt className="pt-0.5 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-white/45">{r.label}</dt>
                <dd className="text-[0.9375rem] leading-relaxed text-white/85">{r.body}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative flex items-center justify-between gap-4 bg-[linear-gradient(180deg,#e9e9e4,#d6d6d0)] px-6 py-3 text-[#0a0a0a] sm:px-8">
          <p className="font-mono text-[0.625rem] uppercase tracking-[0.14em]">
            Vizco × {company} <span className="text-black/45">· AI cover</span>
          </p>
          <p className="flex items-center gap-2 font-mono text-[0.625rem] uppercase tracking-[0.14em]">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--brand)" }} />
            Sample
          </p>
        </div>
      </div>
    </div>
  );
}
