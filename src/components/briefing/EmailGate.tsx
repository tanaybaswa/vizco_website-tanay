"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui";
import { BOOKING_URL } from "@/content/site";
import type { BuildEvent, StepKey } from "@/lib/briefings/instant/types";

type Step = { key: StepKey; label: string; state: "waiting" | "active" | "done" };
type Brand = Extract<BuildEvent, { t: "brand" }>;

const STEPS = (domain: string): Step[] => [
  { key: "read", label: `Reading ${domain}`, state: "active" },
  { key: "brand", label: "Finding the logo, colours and pictures", state: "waiting" },
  { key: "registry", label: "Matching the AI Incident and Loss Registry", state: "waiting" },
  { key: "write", label: "Writing your briefing", state: "waiting" },
  { key: "check", label: "Checking every fact against the site", state: "waiting" },
];

type State =
  | { kind: "idle" }
  | { kind: "error"; message: string }
  | { kind: "building"; domain: string; steps: Step[]; brand: Brand | null; drafts: { field: string; text: string }[]; failed: string | null; opening: string | null };

/** "0:07" */
const clock = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

/**
 * Work email in; the reader's briefing out. A hand-written one opens straight away; otherwise
 * the briefing is built from their company's website while they watch: each step as it really
 * happens, their brand as soon as we find it, and the headline as it's written.
 */
export default function EmailGate() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const [started, setStarted] = useState(0);
  const [now, setNow] = useState(0);
  const panel = useRef<HTMLDivElement>(null);

  const building = state.kind === "building" && !state.failed;

  useEffect(() => {
    if (!building) return;
    const t = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(t);
  }, [building]);

  function apply(e: BuildEvent) {
    setState((s) => {
      if (s.kind !== "building") return s;
      switch (e.t) {
        case "step": {
          const i = s.steps.findIndex((x) => x.key === e.step);
          const steps = s.steps.map((x, j) => {
            if (x.key === e.step) return { ...x, label: e.label, state: e.state };
            // Everything before a step that has started is finished
            if (j < i && x.state !== "done") return { ...x, state: "done" as const };
            return x;
          });
          return { ...s, steps };
        }
        case "brand":
          return { ...s, brand: e };
        case "draft":
          return { ...s, drafts: [...s.drafts, { field: e.field, text: e.text }] };
        case "done":
          return { ...s, steps: s.steps.map((x) => ({ ...x, state: "done" as const })), opening: e.name };
        case "error":
          return { ...s, failed: e.message };
      }
    });
    if (e.t === "done") router.push(e.url);
  }

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (building) return;
    const domain = email.trim().split("@")[1]?.toLowerCase() ?? "";
    setStarted(Date.now());
    setNow(Date.now());
    setState({ kind: "building", domain, steps: STEPS(domain), brand: null, drafts: [], failed: null, opening: null });
    window.setTimeout(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);

    let res: Response;
    try {
      res = await fetch("/api/for/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    } catch {
      return setState({ kind: "error", message: "We couldn't reach the server. Check your connection and try again." });
    }
    if (!res.ok || !res.body) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return setState({ kind: "error", message: data.error ?? "Something went wrong. Try again." });
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    let finished = false;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const e = JSON.parse(line) as BuildEvent;
          if (e.t === "done" || e.t === "error") finished = true;
          apply(e);
        }
      }
    } catch {
      /* the connection dropped; handled below */
    }
    if (!finished) apply({ t: "error", message: "The connection dropped before your briefing was ready. Try again." });
  }

  const s = state.kind === "building" ? state : null;
  const headline = s?.drafts.find((d) => d.field === "headline")?.text;
  const scenarios = s?.drafts.filter((d) => d.field === "scenario").map((d) => d.text) ?? [];

  return (
    <div className="mt-10 max-w-xl">
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="briefing-email" className="sr-only">
          Work email
        </label>
        <input
          id="briefing-email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="you@company.com"
          value={email}
          disabled={building}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state.kind === "error" || (state.kind === "building" && state.failed)) setState({ kind: "idle" });
          }}
          className="h-[3.25rem] min-w-0 flex-1 border border-line-strong bg-surface px-4 text-base text-cream placeholder:text-subtle focus:border-cream focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={building}
          className="group inline-flex h-[3.25rem] items-center justify-center gap-2.5 whitespace-nowrap bg-cream px-7 text-base font-medium text-ink transition-colors hover:bg-accent-deep disabled:opacity-60"
        >
          {building ? (s?.opening ? "Opening" : "Building") : "Build my briefing"}
          <ArrowRight aria-hidden className="h-4 w-4" />
        </button>
      </form>

      <div aria-live="polite" className="mt-5 min-h-6">
        {state.kind === "error" ? <p className="text-[0.9375rem] text-disagree-2">{state.message}</p> : null}

        {s ? (
          <div ref={panel} className="relative mt-2 overflow-hidden bg-[#0a0a0a] text-white shadow-[var(--shadow-lift)]" style={s.brand?.color ? { ["--brand" as string]: s.brand.color } : undefined}>
            <div aria-hidden className="grid-texture pointer-events-none absolute inset-0 opacity-70" />
            <div className="relative flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5 sm:px-6">
              <p className="font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-white/70">{s.failed ? "Stopped" : s.opening ? "Ready" : "Building"} · {s.domain}</p>
              <p className="font-mono text-[0.6875rem] tabular-nums text-white/50">{clock(Math.max(0, now - started))}</p>
            </div>

            <div className="relative px-5 pt-5 sm:px-6">
              <div className="flex items-center gap-4">
                <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white">
                  {s.brand?.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.brand.icon} alt="" referrerPolicy="no-referrer" className="anim-in h-full w-full object-contain p-1.5" />
                  ) : (
                    <span className="h-full w-full animate-pulse bg-white/80" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="font-display block truncate text-[1.625rem] leading-none tracking-[-0.04em]">{s.brand?.name ?? s.domain}</span>
                  <span className="mt-1.5 flex items-center gap-2 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-white/45">
                    <span aria-hidden className="h-1.5 w-1.5" style={{ background: s.brand?.color ? "var(--brand)" : "#ff5a1f" }} />
                    {s.brand ? "Their brand" : "Looking for their brand"}
                  </span>
                </span>
              </div>
              <div className="mt-4 grid h-14 grid-cols-6 gap-1.5">
                {Array.from({ length: 6 }, (_, i) => {
                  const src = s.brand?.images[i];
                  return (
                    <span key={i} className="relative overflow-hidden rounded-[3px] bg-white/[0.06]">
                      {src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt="" referrerPolicy="no-referrer" className="wall-in absolute inset-0 h-full w-full object-cover grayscale" style={{ ["--d" as string]: `${i * 90}ms` }} />
                      ) : null}
                    </span>
                  );
                })}
              </div>
            </div>

            <ol className="relative mt-5 border-t border-white/10 px-5 py-3 sm:px-6">
              {s.steps.map((x) => (
                <li key={x.key} className={`flex items-start gap-3 py-2 text-[0.9375rem] leading-snug transition-colors ${x.state === "waiting" ? "text-white/35" : "text-white/90"}`}>
                  <span aria-hidden className="mt-[0.2rem] flex h-4 w-4 shrink-0 items-center justify-center">
                    {x.state === "done" ? (
                      <Check className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
                    ) : x.state === "active" && !s.failed ? (
                      <span className="signal-dot is-live" style={{ background: "var(--brand, #ff5a1f)" }} />
                    ) : (
                      <span className="h-1.5 w-1.5 bg-white/25" />
                    )}
                  </span>
                  <span>
                    {x.label}
                    {x.key === "write" && (headline || scenarios.length) ? (
                      <span className="mt-2 block space-y-1.5 border-l border-white/15 pl-3 text-[0.8125rem] text-white/60">
                        {headline ? <span className="anim-in block text-white/85">&ldquo;{headline}&rdquo;</span> : null}
                        {scenarios.map((t) => (
                          <span key={t} className="anim-in block">
                            Scenario: {t}
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ol>

            {s.failed ? (
              <div className="relative border-t border-white/10 px-5 py-5 sm:px-6">
                <p className="text-[0.9375rem] text-white">{s.failed}</p>
                <Button href={BOOKING_URL} external className="mt-4 !bg-white !text-[#0a0a0a]">
                  Talk to us
                </Button>
              </div>
            ) : s.opening ? (
              <p className="relative flex items-center gap-3 border-t border-white/10 px-5 py-4 text-[0.9375rem] sm:px-6">
                <span aria-hidden className="signal-dot is-live" style={{ background: "var(--brand, #ff5a1f)" }} />
                Opening {s.opening}&apos;s briefing
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
