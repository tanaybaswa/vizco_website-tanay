/**
 * What an instant briefing can draw on besides the company's own site: reviewed registry figures
 * and cases, and Vizco's own pages to read next. The model chooses among these; it can't add to
 * them. Server only.
 */
import { INSIGHTS } from "@/content/insights";
import corgiRegistry from "@/content/briefings/corgi.registry.json";
import type { RegistrySnapshot, SnapshotCase } from "@/lib/briefings/snapshot";

/**
 * The registry snapshot behind every instant briefing: the six lines most companies buy (Tech
 * E&O, cyber, media, D&O, employment practices, general liability), and six reviewed cases. It is
 * Corgi's snapshot, whose slice is exactly those lines. Refresh it with the registry script.
 */
const SNAPSHOT = corgiRegistry as RegistrySnapshot;

export const REGISTRY = {
  build: SNAPSHOT.build,
  fetchedAt: SNAPSHOT.fetchedAt,
  records: SNAPSHOT.slice.records,
  of: SNAPSHOT.slice.of,
  byYear: SNAPSHOT.slice.byYear,
  label: "Tech E&O, cyber, media, D&O, employment practices and general liability",
};

export const CASES: SnapshotCase[] = SNAPSHOT.cases;

export type Read = { slug: string; href: string; tag: string; title: string; dek: string };

export const READS: Read[] = [
  ...INSIGHTS.map((i) => ({ slug: i.slug, href: `/insights/${i.slug}`, tag: i.tag, title: i.title, dek: i.dek })),
  {
    slug: "enterprise",
    href: "/enterprise",
    tag: "For enterprises",
    title: "Cover for the AI you run, and the AI you buy",
    dek: "How Vizco reviews an enterprise's insurance against its own AI and its AI vendors.",
  },
  {
    slug: "startups",
    href: "/startups",
    tag: "For AI companies",
    title: "Insured for the deal, and after it",
    dek: "How Vizco makes an AI company insurable and provides what enterprise procurement asks for.",
  },
  {
    slug: "the-problem",
    href: "/the-problem",
    tag: "The problem",
    title: "Exclusions and silent AI",
    dek: "Why business insurance is pulling back from AI, and where that leaves the companies that use it.",
  },
  {
    slug: "emerging-risk",
    href: "/emerging-risk",
    tag: "Emerging risk",
    title: "Physical AI and autonomous systems",
    dek: "Humanoid robots, autonomous vehicles and other AI that acts in the physical world.",
  },
];
