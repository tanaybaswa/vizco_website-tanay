"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui";
import { BOOKING_URL } from "@/content/site";
import type { BuildEvent } from "@/lib/briefings/instant/types";

/** What the reader sees while their briefing is built: plain words, not the machinery. */
const STAGES = [
  "Building your briefing",
  "Getting to know your company",
  "Seeing where Vizco can help",
  "Assessing your options",
  "Putting it all together",
  "Opening your briefing",
];
const OPENING = STAGES.length - 1;
/** The stages the writing step moves through on its own, since it's the long one */
const WRITING = [2, 3, 4];

type State = { kind: "idle" } | { kind: "error"; message: string } | { kind: "building"; stage: number; company: string | null };

/**
 * Work email in; the reader's briefing out. A hand-written one opens straight away; otherwise it
 * is built from their company's website in about ten seconds, behind a spinner and a few words.
 */
export default function EmailGate() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  const building = state.kind === "building";
  const stage = state.kind === "building" ? state.stage : 0;

  // While Claude writes, move through the writing stages so the wait never looks stuck.
  useEffect(() => {
    if (!building || stage < WRITING[0] || stage >= WRITING[WRITING.length - 1]) return;
    const t = window.setTimeout(() => {
      setState((s) => (s.kind === "building" && s.stage === stage ? { ...s, stage: stage + 1 } : s));
    }, 2600);
    return () => window.clearTimeout(t);
  }, [building, stage]);

  /** Server events only ever move the reader forward. */
  function advance(to: number, company?: string) {
    setState((s) => (s.kind === "building" ? { ...s, stage: Math.max(s.stage, to), company: company ?? s.company } : s));
  }

  function apply(e: BuildEvent) {
    switch (e.t) {
      case "brand":
        return advance(1, e.name);
      case "step":
        if (e.step === "write" && e.state === "active") return advance(2);
        if (e.step === "check") return advance(4);
        return;
      case "done":
        advance(OPENING, e.name);
        router.push(e.url);
        return;
      case "error":
        setState({ kind: "error", message: e.message });
        return;
    }
  }

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (building) return;
    setState({ kind: "building", stage: 0, company: null });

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
    if (!finished) setState({ kind: "error", message: "The connection dropped before your briefing was ready. Try again." });
  }

  const company = state.kind === "building" ? state.company : null;
  const label = stage === 1 && company ? `Getting to know ${company}` : STAGES[stage];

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
            if (state.kind === "error") setState({ kind: "idle" });
          }}
          className="h-[3.25rem] min-w-0 flex-1 border border-line-strong bg-surface px-4 text-base text-cream placeholder:text-subtle focus:border-cream focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={building}
          className="group inline-flex h-[3.25rem] items-center justify-center gap-2.5 whitespace-nowrap bg-cream px-7 text-base font-medium text-ink transition-colors hover:bg-accent-deep disabled:opacity-60"
        >
          {building ? "Building" : "Build my briefing"}
          <ArrowRight aria-hidden className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-5 min-h-6">
        {state.kind === "error" ? (
          <div role="alert" className="border border-line-dark bg-surface p-6 shadow-[var(--shadow-card)]">
            <p className="text-[1.0625rem] font-medium text-cream">{state.message}</p>
            <Button href={BOOKING_URL} external className="mt-5">
              Talk to us
            </Button>
          </div>
        ) : null}

        {building ? (
          <div className="anim-in mt-2 overflow-hidden border border-line-dark bg-surface shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-5 p-6">
              <span aria-hidden className="relative flex h-11 w-11 shrink-0 items-center justify-center">
                <span className="spinner-track absolute inset-0" />
                <span className="spinner-ring absolute inset-0" />
                <span className="signal-dot is-live" />
              </span>
              <div className="min-w-0" role="status" aria-live="polite">
                <p key={label} className="anim-in truncate text-[1.0625rem] font-medium tracking-[-0.015em] text-cream">
                  {label}
                </p>
                <p className="mt-1 text-[0.875rem] text-subtle">This takes about ten seconds.</p>
              </div>
            </div>
            <div aria-hidden className="h-[2px] bg-line-dark">
              <div className="h-full bg-cream transition-[width] duration-700 ease-out" style={{ width: `${((stage + 1) / STAGES.length) * 100}%` }} />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
