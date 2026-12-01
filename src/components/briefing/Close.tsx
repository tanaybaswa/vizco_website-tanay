import Reveal from "@/components/Reveal";
import { Container, SwapArrow } from "@/components/ui";
import ShareButton from "@/components/briefing/ShareButton";
import type { Briefing } from "@/content/briefings/types";
import { BOOKING_URL } from "@/content/site";

/** The closing call to action, in the black panel: book a call, or pass the page on. */
export default function Close({ briefing: b }: { briefing: Briefing }) {
  return (
    <section className="relative overflow-hidden border-b border-ink/10 bg-cream py-20 text-ink sm:py-28">
      <div aria-hidden className="grid-texture pointer-events-none absolute inset-0" />
      <Container className="relative">
        <Reveal className="grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <div>
            <p className="eyebrow flex items-center gap-3 text-ink/55">
              <span aria-hidden className="signal-dot is-live" />
              Next
            </p>
            <h2 className="font-display t-h2 mt-7 max-w-3xl text-balance">{b.close.title}</h2>
            <p className="t-lead mt-6 max-w-2xl text-pretty text-ink/65">{b.close.body}</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative inline-flex h-[3.25rem] items-center gap-2.5 overflow-hidden whitespace-nowrap bg-ink px-7 text-base font-medium tracking-[-0.012em] text-cream transition-colors hover:bg-ink-3"
            >
              Talk to us
              <SwapArrow />
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-signal transition-transform duration-500 group-hover:scale-x-100" />
            </a>
            <ShareButton title={`Vizco × ${b.org.name}: a private briefing`} tone="dark" />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
