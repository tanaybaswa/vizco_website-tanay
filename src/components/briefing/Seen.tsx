import { ArrowUpRight } from "lucide-react";
import Reveal from "@/components/Reveal";
import { Block } from "@/components/ui";
import type { Briefing, BriefingSource } from "@/content/briefings/types";

/** Source links beside a claim, in the style of Cite. */
export function Sources({ sources }: { sources: BriefingSource[] }) {
  return (
    <span className="ml-1.5 inline-flex flex-wrap gap-x-2 align-baseline">
      {sources.map((s) => (
        <a
          key={s.href}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 whitespace-nowrap font-mono text-[0.7em] font-normal uppercase tracking-wide text-cream-muted underline decoration-1 underline-offset-2 transition-colors hover:text-cream"
        >
          {s.label}
          <ArrowUpRight aria-hidden className="h-[1em] w-[1em]" />
        </a>
      ))}
    </span>
  );
}

/** What we see at their organization: cited facts, then what they mean, in the black panel. */
export default function Seen({ briefing: b }: { briefing: Briefing }) {
  return (
    <Block id="seen" number="01" label="What we see" title={b.seen.title}>
      <ol className="mt-12 border-t border-line-dark">
        {b.seen.facts.map((f, i) => (
          <Reveal as="li" key={f.text} delay={i * 70} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-b border-line-dark py-6 sm:grid-cols-[3.5rem_1fr]">
            <span className="pt-1 font-mono text-[0.6875rem] text-subtle">{String(i + 1).padStart(2, "0")}</span>
            <p className="max-w-[42rem] text-[1.0625rem] leading-relaxed tracking-[-0.012em] text-cream sm:text-lg">
              {f.text}
              <Sources sources={f.sources} />
            </p>
          </Reveal>
        ))}
      </ol>
      <Reveal className="relative mt-12 overflow-hidden bg-cream p-8 text-ink sm:p-10 lg:p-12">
        <div aria-hidden className="grid-texture pointer-events-none absolute inset-0 opacity-40" />
        <p className="eyebrow relative flex items-center gap-3 text-ink/55">
          <span aria-hidden className="signal-dot" />
          What it means
        </p>
        <p className="relative mt-6 max-w-[46rem] text-balance text-[1.25rem] leading-snug tracking-[-0.02em] sm:text-[1.5rem]">{b.seen.takeaway}</p>
      </Reveal>
    </Block>
  );
}
