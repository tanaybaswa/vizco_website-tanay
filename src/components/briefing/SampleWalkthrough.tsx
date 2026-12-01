"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, Check, CircleAlert, TriangleAlert } from "lucide-react";
import type { Artifact, Briefing, Tone } from "@/content/briefings/types";

const TONE: Record<Tone, { Icon: typeof Check; cls: string; word: string }> = {
  ok: { Icon: Check, cls: "text-ok", word: "In order" },
  warn: { Icon: TriangleAlert, cls: "text-warn", word: "Watch" },
  risk: { Icon: CircleAlert, cls: "text-disagree-2", word: "Finding" },
};

function Mark({ tone }: { tone?: Tone }) {
  if (!tone) return <span aria-hidden className="mt-[0.4em] block h-1.5 w-1.5 shrink-0 bg-line-strong" />;
  const { Icon, cls, word } = TONE[tone];
  return (
    <span className={`mt-[0.15em] shrink-0 ${cls}`}>
      <Icon aria-hidden className="h-4 w-4" strokeWidth={2.25} />
      <span className="sr-only">{word}: </span>
    </span>
  );
}

function ArtifactView({ a }: { a: Artifact }) {
  if (a.kind === "table") {
    return (
      <dl className="divide-y divide-line-dark border-y border-line-dark">
        {a.rows.map((r) => (
          <div key={r.label} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <dt className="text-[0.875rem] text-cream-muted">{r.label}</dt>
            <dd className="flex gap-2.5 text-[0.9375rem] font-medium leading-snug text-cream">
              <Mark tone={r.tone} />
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <ol className="relative border-l border-line-strong pl-6">
      {a.events.map((e) => (
        <li key={e.when} className="relative pb-6 last:pb-0">
          <span aria-hidden className="absolute -left-[1.6875rem] top-1 h-2.5 w-2.5 border border-cream bg-surface" />
          <p className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-subtle">{e.when}</p>
          <p className="mt-1.5 flex gap-2.5 text-[0.9375rem] font-medium leading-snug text-cream">
            <Mark tone={e.tone} />
            {e.text}
          </p>
        </li>
      ))}
    </ol>
  );
}

/**
 * The sample submission: the reader steps through it with the tabs, the arrows or the keyboard.
 * Deterministic, no model calls, and labeled as a sample on every screen.
 */
export default function SampleWalkthrough({ sample, org }: { sample: Briefing["sample"]; org: string }) {
  const [at, setAt] = useState(0);
  const [dir, setDir] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const steps = sample.steps;
  const step = steps[at];

  const go = (i: number, focus = false) => {
    const next = (i + steps.length) % steps.length;
    setDir(next > at ? 1 : -1);
    setAt(next);
    if (focus) tabs.current[next]?.focus();
  };

  const onKey = (e: KeyboardEvent) => {
    const k = e.key;
    if (k === "ArrowRight" || k === "ArrowDown") go(at + 1, true);
    else if (k === "ArrowLeft" || k === "ArrowUp") go(at - 1, true);
    else if (k === "Home") go(0, true);
    else if (k === "End") go(steps.length - 1, true);
    else return;
    e.preventDefault();
  };

  return (
    <div className="mt-12 grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.6fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="relative overflow-hidden bg-cream p-6 text-ink sm:p-7">
          <p className="eyebrow flex items-center gap-3 text-ink/55">
            <span className="bg-signal px-1.5 py-0.5 text-[0.625rem] text-signal-ink">Sample</span>
            Illustrative applicant
          </p>
          <p className="mt-4 text-[1.0625rem] leading-snug tracking-[-0.015em]">{sample.subject}</p>
        </div>
        <div role="tablist" aria-label="Steps in the sample submission" onKeyDown={onKey} className="flex overflow-x-auto border border-line-dark bg-surface lg:block">
          {steps.map((s, i) => {
            const on = i === at;
            return (
              <button
                key={s.title}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                role="tab"
                id={`sample-tab-${i}`}
                aria-selected={on}
                aria-controls="sample-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => go(i)}
                className={`group relative flex shrink-0 items-start gap-3 border-r border-line-dark px-4 py-3.5 text-left transition-colors last:border-r-0 lg:w-full lg:gap-4 lg:border-b lg:border-r-0 lg:px-5 lg:py-4 lg:last:border-b-0 ${
                  on ? "bg-ink-2" : "hover:bg-ink"
                }`}
              >
                <span aria-hidden className={`absolute inset-x-0 bottom-0 h-[3px] transition-colors lg:inset-x-auto lg:inset-y-0 lg:left-0 lg:h-auto lg:w-[3px] ${on ? "bg-signal" : "bg-transparent"}`} />
                <span className={`pt-0.5 font-mono text-[0.6875rem] ${on ? "text-cream" : "text-subtle"}`}>{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0">
                  <span className={`block text-[0.9375rem] font-medium ${on ? "text-cream" : "text-cream-muted group-hover:text-cream"}`}>{s.title}</span>
                  <span className="mt-0.5 hidden text-[0.8125rem] leading-snug text-subtle lg:block">{s.caption}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="tabpanel"
        id="sample-panel"
        aria-labelledby={`sample-tab-${at}`}
        className="relative flex min-h-[26rem] min-w-0 flex-col border border-line-dark bg-surface shadow-[var(--shadow-paper)]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line-dark px-6 py-4 sm:px-8">
          <p className="eyebrow text-cream-muted">
            Vizco evidence &middot; for {org} &middot; <span className="text-signal">Sample</span>
          </p>
          <p className="whitespace-nowrap font-mono text-[0.6875rem] text-subtle">
            {at + 1} / {steps.length}
          </p>
        </div>
        <div key={at} className="panel-swap flex-1 px-6 py-7 sm:px-8 sm:py-8" style={{ "--from": `${dir * 24}px` } as CSSProperties}>
          <h3 className="font-display text-[1.625rem] leading-none tracking-[-0.03em] text-cream">{step.artifact.title}</h3>
          <p className="mt-3 text-[0.9375rem] text-cream-muted">{step.caption}</p>
          <div className="mt-7">
            <ArtifactView a={step.artifact} />
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-line-dark px-6 py-4 sm:px-8">
          <div aria-hidden className="h-[2px] flex-1 bg-line-dark">
            <div className="h-full bg-cream transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ width: `${((at + 1) / steps.length) * 100}%` }} />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => go(at - 1)}
              aria-label="Previous step"
              className="flex h-10 w-10 items-center justify-center border border-line-strong text-cream transition-colors hover:border-cream hover:bg-cream hover:text-ink"
            >
              <ArrowLeft aria-hidden className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => go(at + 1)}
              aria-label={at === steps.length - 1 ? "Back to the first step" : "Next step"}
              className="flex h-10 items-center gap-2 border border-cream bg-cream px-4 text-[0.875rem] font-medium text-ink transition-colors hover:bg-accent-deep"
            >
              {at === steps.length - 1 ? "Start again" : `Next: ${steps[at + 1].title}`}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <p className="text-balance text-[1.0625rem] leading-snug tracking-[-0.015em] text-cream lg:col-span-2 lg:mt-4">
        <span aria-hidden className="mr-3 inline-block h-2 w-2 bg-signal align-middle" />
        {sample.outcome}
      </p>
    </div>
  );
}
