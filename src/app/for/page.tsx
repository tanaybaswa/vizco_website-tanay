import type { Metadata } from "next";
import EmailGate from "@/components/briefing/EmailGate";
import { Container, Label } from "@/components/ui";

/** The way in to a briefing: unlisted, never indexed. */
export const metadata: Metadata = {
  title: "Your briefing",
  description: "A private Vizco briefing for your company, built from its website in seconds.",
  robots: { index: false, follow: false },
};

const INSIDE = [
  { n: "01", title: "Where it could go wrong", line: "Three ways your company's AI could turn into a claim, and what today's cover tends to do." },
  { n: "02", title: "The record", line: "Real AI incidents and court decisions from our registry, picked for you." },
  { n: "03", title: "Working together", line: "What Vizco would do for your company, step by step." },
  { n: "04", title: "Made for you", line: "Your company's name, brand and products throughout. Yours to send to your team." },
];

export default function BriefingsEntry() {
  return (
    <main>
      <section className="relative isolate">
        <Container className="pb-24 pt-10 sm:pb-32 sm:pt-16 lg:pt-24">
          <div className="grid gap-16 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-20">
            <div>
              <Label live className="anim-in">
                Briefings &middot; Alpha
              </Label>
              <h1
                className="wipe font-display t-h1 anim-in mt-7 text-balance text-cream [&_.block-mark]:inline-block [&_.block-mark]:leading-[1.08]"
                style={{ animationDelay: "60ms" }}
              >
                Your Vizco briefing, <span className="block-mark">in seconds.</span>
              </h1>
              <p className="t-lead anim-in mt-8 max-w-[34rem] text-pretty text-cream-muted" style={{ animationDelay: "140ms" }}>
                Enter your work email. We&apos;ll read your company&apos;s website and build a private briefing made for you, while you
                watch.
              </p>
              <div className="anim-in" style={{ animationDelay: "220ms" }}>
                <EmailGate />
              </div>
              <p className="mt-6 max-w-md text-[0.8125rem] leading-relaxed text-subtle">
                We use your email to find your company&apos;s website and to greet you by your first name. We don&apos;t keep the address
                itself. Pages are built automatically from public information.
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
