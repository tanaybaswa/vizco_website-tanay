"use client";

import { useEffect, useState } from "react";
import { Check, Link2 } from "lucide-react";

/**
 * Sends the page to colleagues: the share sheet on phones, otherwise the address copied to the
 * clipboard. When neither is allowed, it says to copy the address bar.
 */
export default function ShareButton({ title, tone = "light", className = "" }: { title: string; tone?: "light" | "dark"; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const t = window.setTimeout(() => setState("idle"), 2400);
    return () => window.clearTimeout(t);
  }, [state]);

  async function share() {
    const url = window.location.href.split("#")[0];
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  const look =
    tone === "dark"
      ? "border border-ink/30 text-ink hover:border-ink"
      : "border border-line-strong bg-surface text-cream hover:border-cream";

  return (
    <button
      type="button"
      onClick={share}
      className={`inline-flex h-[3.25rem] select-none items-center justify-center gap-2.5 whitespace-nowrap px-7 text-base font-medium tracking-[-0.012em] transition-[border-color,scale] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] ${look} ${className}`}
    >
      {state === "copied" ? <Check aria-hidden className="h-4 w-4 text-ok" /> : <Link2 aria-hidden className="h-4 w-4" />}
      <span aria-live="polite">{state === "copied" ? "Link copied" : state === "failed" ? "Copy the address bar" : "Send to your team"}</span>
    </button>
  );
}
