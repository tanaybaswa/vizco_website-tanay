import Reveal from "@/components/Reveal";
import { Block } from "@/components/ui";
import type { Briefing } from "@/content/briefings/types";

/** Vizco's five steps, told from their side, each with what they get out of it. */
export default function Together({ briefing: b }: { briefing: Briefing }) {
  return (
    <Block id="together" number="03" label="Working together" title={b.together.title} sub={b.together.sub}>
      <ol className="mt-12 border-t border-cream">
        {b.together.steps.map((s, i) => (
          <Reveal
            as="li"
            key={s.title}
            delay={i * 60}
            className="grid gap-x-8 gap-y-3 border-b border-line-dark py-7 md:grid-cols-[2.5rem_8.5rem_minmax(0,1fr)_minmax(0,0.8fr)] md:items-baseline"
          >
            <span className="font-mono text-[0.6875rem] text-subtle">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="font-display text-[1.5rem] leading-none tracking-[-0.03em] text-cream">{s.title}</h3>
            <p className="text-[0.9375rem] leading-relaxed text-cream-muted sm:text-base">{s.body}</p>
            <p className="flex gap-2.5 text-[0.9375rem] font-medium leading-snug text-cream">
              <span aria-hidden className="mt-[0.45em] h-1.5 w-1.5 shrink-0 bg-signal" />
              {s.get}
            </p>
          </Reveal>
        ))}
      </ol>
    </Block>
  );
}
