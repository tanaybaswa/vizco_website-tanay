import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import BriefingHero from "@/components/briefing/BriefingHero";
import Close from "@/components/briefing/Close";
import Losses from "@/components/briefing/Losses";
import SampleWalkthrough from "@/components/briefing/SampleWalkthrough";
import Seen from "@/components/briefing/Seen";
import Together from "@/components/briefing/Together";
import InstantBriefingView from "@/components/briefing/instant/InstantBriefingView";
import { Block, Faq } from "@/components/ui";
import { briefingById } from "@/content/briefings";
import { loadPage } from "@/lib/briefings/instant/store";

/**
 * A briefing: a private page made for one organization. Hand-written ones come with the site;
 * instant ones (made at /for from a company's website) are read from the store. Rendered on every
 * request, never cached, so a revoked page goes at once. Unknown ids 404. Never indexed, never in
 * the sitemap or llms.txt. See docs/briefings-status.md.
 */
export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

const instant = cache((id: string) => loadPage(id));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const robots = { index: false, follow: false, nocache: true };
  const entry = briefingById(id);
  if (entry) {
    const b = entry.briefing;
    const title = `Vizco × ${b.org.name}: a private briefing`;
    return {
      title: { absolute: title },
      description: b.hero.sub,
      robots,
      openGraph: { title, description: b.hero.sub, type: "website", images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: title }] },
      twitter: { card: "summary_large_image", title, description: b.hero.sub },
    };
  }
  const found = await instant(id);
  if (!found) return { robots };
  const { briefing: b, page } = found;
  const title = `Vizco × ${b.brand.name}: ${page.first ? `prepared for ${page.first}` : "a private briefing"}`;
  return {
    title: { absolute: title },
    description: b.copy.sub,
    robots,
    openGraph: { title, description: b.copy.sub, type: "website", images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description: b.copy.sub },
  };
}

export default async function BriefingPage({ params }: { params: Params }) {
  const { id } = await params;
  const entry = briefingById(id);
  if (!entry) {
    const found = await instant(id);
    if (!found) notFound();
    return <InstantBriefingView b={found.briefing} first={found.page.first} />;
  }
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
