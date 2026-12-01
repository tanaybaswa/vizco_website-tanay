import type { Metadata } from "next";
import EmailGate from "@/components/briefing/EmailGate";
import { Container, Label } from "@/components/ui";

/** The way in to a briefing: unlisted, never indexed. */
export const metadata: Metadata = {
  title: "Your briefing",
  description: "Private briefings Vizco prepares for its partners and clients.",
  robots: { index: false, follow: false },
};

const INSIDE = [
  { n: "01", title: "What we see", line: "Your business, as the public record describes it, every fact cited." },
  { n: "02", title: "The losses", line: "The AI incidents and court decisions that matter to you, from our registry." },
  { n: "03", title: "Working together", line: "What Vizco would do, step by step, and what you'd get." },
  { n: "04", title: "A worked sample", line: "Our evidence, on one illustrative case you can click through." },
];

export default function BriefingsEntry() {
  return (
    <main>
      <section className="relative isolate">
        <Container className="pb-24 pt-10 sm:pb-32 sm:pt-16 lg:pt-24">
          <div className="grid gap-16 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-20">
            <div>
              <Label live className="anim-in">
                Briefings &middot; By invitation
              </Label>
              <h1
                className="wipe font-display t-h1 anim-in mt-7 text-balance text-cream [&_.block-mark]:inline-block [&_.block-mark]:leading-[1.08]"
                style={{ animationDelay: "60ms" }}
              >
                Your <span className="block-mark">Vizco briefing.</span>
              </h1>
              <p className="t-lead anim-in mt-8 max-w-[34rem] text-pretty text-cream-muted" style={{ animationDelay: "140ms" }}>
                We prepare a private briefing for each of our partners and clients. Enter your work email to open yours.
              </p>
              <div className="anim-in" style={{ animationDelay: "220ms" }}>
                <EmailGate />
              </div>
              <p className="mt-6 max-w-md text-[0.8125rem] leading-relaxed text-subtle">
                We use your email only to find your briefing, and don&apos;t keep it.
              </p>
            </div>
            <aside className="anim-in self-end border-t border-cream" style={{ animationDelay: "300ms" }} aria-label="What a briefing holds">
              <p className="eyebrow pt-5 text-cream-muted">Inside every briefing</p>
              <ol className="mt-4">
                {INSIDE.map((i) => (
                  <li key={i.n} className="grid grid-cols-[2.25rem_1fr] gap-x-3 border-b border-line-dark py-5">
                    <span className="pt-0.5 font-mono text-[0.6875rem] text-subtle">{i.n}</span>
                    <span>
                      <span className="block text-base font-medium text-cream">{i.title}</span>
                      <span className="mt-1 block text-[0.9375rem] leading-snug text-cream-muted">{i.line}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        </Container>
      </section>
    </main>
  );
}
