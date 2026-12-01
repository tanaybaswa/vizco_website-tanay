"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui";
import { BOOKING_URL } from "@/content/site";

type State = { kind: "idle" } | { kind: "busy" } | { kind: "opening"; org: string } | { kind: "none"; domain: string } | { kind: "error"; message: string };

/** Work email in; the reader's briefing, or a polite "invite-only" with a way to talk to us. */
export default function EmailGate() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (state.kind === "busy" || state.kind === "opening") return;
    setState({ kind: "busy" });
    try {
      const res = await fetch("/api/for/enter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const data = (await res.json()) as { found?: boolean; url?: string; org?: string; error?: string };
      if (!res.ok) return setState({ kind: "error", message: data.error ?? "Something went wrong. Try again." });
      if (data.found && data.url) {
        setState({ kind: "opening", org: data.org ?? "your" });
        router.push(data.url);
      } else {
        setState({ kind: "none", domain: email.trim().split("@")[1]?.toLowerCase() ?? "your company" });
      }
    } catch {
      setState({ kind: "error", message: "We couldn't reach the server. Check your connection and try again." });
    }
  }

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
          onChange={(e) => {
            setEmail(e.target.value);
            if (state.kind === "none" || state.kind === "error") setState({ kind: "idle" });
          }}
          className="h-[3.25rem] min-w-0 flex-1 border border-line-strong bg-surface px-4 text-base text-cream placeholder:text-subtle focus:border-cream focus:outline-none"
        />
        <button
          type="submit"
          disabled={state.kind === "busy" || state.kind === "opening"}
          className="group inline-flex h-[3.25rem] items-center justify-center gap-2.5 whitespace-nowrap bg-cream px-7 text-base font-medium text-ink transition-colors hover:bg-accent-deep disabled:opacity-60"
        >
          {state.kind === "busy" ? "Finding it" : state.kind === "opening" ? "Opening" : "Open my briefing"}
          <ArrowRight aria-hidden className="h-4 w-4" />
        </button>
      </form>

      <div aria-live="polite" className="mt-5 min-h-6">
        {state.kind === "opening" ? (
          <p className="flex items-center gap-3 text-[0.9375rem] text-cream">
            <span aria-hidden className="signal-dot is-live" />
            Opening {state.org === "your" ? "your" : `${state.org}'s`} briefing.
          </p>
        ) : state.kind === "error" ? (
          <p className="text-[0.9375rem] text-disagree-2">{state.message}</p>
        ) : state.kind === "none" ? (
          <div className="border border-line-dark bg-surface p-6 shadow-[var(--shadow-card)]">
            <p className="text-[1.0625rem] font-medium text-cream">We don&apos;t have a briefing for {state.domain} yet.</p>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-cream-muted">
              Briefings are prepared for our partners and clients, by invitation. If you&apos;d like one for your company, talk to us.
            </p>
            <Button href={BOOKING_URL} external className="mt-5">
              Talk to us
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
