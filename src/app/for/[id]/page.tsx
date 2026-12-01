import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BriefingHero from "@/components/briefing/BriefingHero";
import Close from "@/components/briefing/Close";
import Losses from "@/components/briefing/Losses";
import SampleWalkthrough from "@/components/briefing/SampleWalkthrough";
import Seen from "@/components/briefing/Seen";
import Together from "@/components/briefing/Together";
import { Block, Faq } from "@/components/ui";
import { BRIEFINGS, briefingById } from "@/content/briefings";

/**
 * A briefing: a private page made for one organization. Every id is known at build time, so any
 * other address 404s. Never indexed, never in the sitemap or llms.txt. See docs/briefings.md.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return BRIEFINGS.map((b) => ({ id: b.id }));
}

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const entry = briefingById((await params).id);
  if (!entry) return {};
  const b = entry.briefing;
  const title = `Vizco × ${b.org.name}: a private briefing`;
  return {
    title: { absolute: title },
    description: b.hero.sub,
    robots: { index: false, follow: false, nocache: true },
    openGraph: { title, description: b.hero.sub, type: "website", images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description: b.hero.sub },
  };
}

export default async function BriefingPage({ params }: { params: Params }) {
  const entry = briefingById((await params).id);
  if (!entry) notFound();
  const b = entry.briefing;

  return (
    <main>
      <BriefingHero entry={entry} />
      <Seen briefing={b} />
      <Losses entry={entry} />
      <Together briefing={b} />
      <Block id="sample" number="04" label="A sample submission" title={b.sample.title} sub={b.sample.sub}>
        <SampleWalkthrough sample={b.sample} org={b.org.name} />
      </Block>
      <Block id="questions" number="05" label="Questions" title="Before we talk.">
        <Faq items={b.questions} className="mt-10 max-w-3xl" />
      </Block>
      <Close briefing={b} />
    </main>
  );
}
