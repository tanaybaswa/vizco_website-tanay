import { COMPASS_ENABLED } from "@/lib/flags";

export const SITE_NAME = "VizCo";
export const SITE_URL = "https://vizco.co";
export const TAGLINE = "The AI & Emerging Risk Specialty Broker";
export const BOOKING_URL = "https://calendar.app.google/UUfjxJN178KsGvCGA";
export const CONTACT_EMAIL = "info@vizco.co";
export const CHECKER_URL = "https://platform.vizco.app/";
export const LOGIN_URL = "https://platform.vizco.app/";

/** `short` is the desktop bar's label when space is tight; menus use `label`. */
export type NavLink = { label: string; href: string; external?: boolean; badge?: string; short?: string };
/** A link inside a header menu, with one line on what's there */
export type MenuLink = NavLink & { desc: string };
export type MenuKey = "enterprise" | "startups" | "coverage" | "insights" | "about";
/** `also`: other pages that light up this item as the current section */
export type NavItem = NavLink & { menu?: MenuKey; also?: string[] };

/** Leaves out links to the AI Cover Compass while its flag is off (see src/lib/flags.ts). */
const flagged = <T extends NavLink>(links: T[]): T[] => links.filter((l) => COMPASS_ENABLED || !l.href.startsWith("/compass"));

/** Header navigation. The two audience pages lead, and the header draws a divider after them. */
export const NAV: NavItem[] = flagged([
  { label: "For enterprises", href: "/enterprise", menu: "enterprise" },
  { label: "For startups", href: "/startups", menu: "startups" },
  { label: "AI Cover Compass", short: "Compass", href: "/compass", badge: "New" },
  { label: "What we cover", href: "/#coverage", menu: "coverage" },
  { label: "Emerging risk", href: "/emerging-risk" },
  { label: "Insights", href: "/insights", menu: "insights", also: ["/the-problem"] },
  { label: "About", href: "/about", menu: "about", also: ["/contact"] },
]);
export const NAV_AUDIENCES = 2;

/**
 * Every header menu has the same three parts: what this is (title, body, overview link),
 * the links in the middle, and a black card on the right. A card without a link closes
 * with "Talk to us". The middle of "What we cover" comes from src/content/exposures.ts,
 * and of "Insights" from src/content/insights.ts.
 */
export type MenuCard = { label: string; title: string; body: string; link?: NavLink };
export type Menu = { title: string; body: string; overview: NavLink; links?: MenuLink[]; card: MenuCard };

export const MENUS: Record<MenuKey, Menu> = {
  enterprise: {
    title: "Cover for the AI you run, and the AI you buy.",
    body: "We review your insurance against your own AI and your AI vendors, then place cover for the gaps.",
    overview: { label: "Enterprise overview", href: "/enterprise" },
    links: [
      { label: "How AI goes wrong", desc: "Twelve failure modes we check your cover against.", href: "/enterprise#problem" },
      { label: "Our approach", desc: "The AI you run and the AI you buy, reviewed together.", href: "/enterprise#approach" },
      { label: "How it works", desc: "From AI inventory to covered, and kept covered.", href: "/enterprise#process" },
      { label: "Questions", desc: "What risk teams ask us.", href: "/enterprise#faq" },
    ],
    card: { label: "Next step", title: "Send us your AI inventory.", body: "We'll show you where your insurance stops short." },
  },
  startups: {
    title: "Insured for the deal, and after it.",
    body: "We make your AI insurable, place the cover and provide the certificates enterprise procurement asks for.",
    overview: { label: "Startup overview", href: "/startups" },
    links: [
      { label: "Why deals stall", desc: "What procurement, legal and security ask for.", href: "/startups#problem" },
      { label: "What you get", desc: "Everything your buyer asks for, in one place.", href: "/startups#deliverable" },
      { label: "How it works", desc: "Assess, mitigate, place, monitor, report.", href: "/startups#process" },
      { label: "Questions", desc: "What founders ask us.", href: "/startups#faq" },
    ],
    card: { label: "Next step", title: "Show us the deal you're closing.", body: "Send the questionnaire or contract clause that's holding it up." },
  },
  coverage: {
    title: "Twelve ways AI goes wrong.",
    body: "Grouped by what goes wrong. For each one we check your policy, your system, and how it's tested.",
    overview: { label: "Explore the risk map", href: "/#coverage" },
    card: {
      label: "Emerging risk",
      title: "Physical AI. Real-world risk.",
      body: "Humanoid robots, robots at work and autonomous systems, before existing insurance catches up.",
      link: { label: "See emerging risk", href: "/emerging-risk" },
    },
  },
  insights: {
    title: "What's changing in AI risk.",
    body: "Short, sourced reads on AI liability, AI exclusions and silent AI.",
    overview: { label: "All insights", href: "/insights" },
    card: {
      label: "The problem",
      title: "Most insurance says nothing about AI. More now excludes it.",
      body: "The full guide to AI exclusions and silent AI. Every claim sourced.",
      link: { label: "Read the guide", href: "/the-problem" },
    },
  },
  about: {
    title: "AI researchers, on your side.",
    body: "We came to insurance from AI research, to make AI visible to insurers and insurable for you.",
    overview: { label: "About VizCo", href: "/about" },
    links: [
      { label: "Why we exist", desc: "Insurers can only cover what they can see.", href: "/about#why" },
      { label: "The team", desc: "Who you'll work with.", href: "/about#team" },
      { label: "Advisors", desc: "Who we learn from.", href: "/about#advisors" },
      { label: "Contact", desc: "Book a call or email us.", href: "/contact" },
    ],
    card: { label: "Contact", title: "Have a question about your AI?", body: "Ask us. We'll tell you plainly what your insurance says." },
  },
};

/**
 * The strip above the header. It promotes the AI Cover Compass everywhere except on the
 * Compass itself, where it falls back to the free coverage check. It also shows the check
 * while the Compass flag is off. To retire the launch promotion, point PROMO at the checker.
 */
export const PROMO = {
  href: "/compass",
  badge: "New",
  label: "Where do you stand on AI cover?",
  more: "Play the AI Cover Compass",
};
export const CHECKER_PROMO = { href: CHECKER_URL, label: "Free AI coverage check", more: "See what your insurance says about your AI" };

export const FOOTER_GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: "For startups",
    links: [
      { label: "Overview", href: "/startups" },
      { label: "How it works", href: "/startups#process" },
      { label: "What you get", href: "/startups#deliverable" },
    ],
  },
  {
    title: "For enterprise",
    links: [
      { label: "Overview", href: "/enterprise" },
      { label: "Our approach", href: "/enterprise#approach" },
      { label: "How it works", href: "/enterprise#process" },
    ],
  },
  {
    title: "Company",
    links: flagged([
      { label: "The problem", href: "/the-problem" },
      { label: "Insights", href: "/insights" },
      { label: "Emerging risk", href: "/emerging-risk" },
      { label: "AI Cover Compass", href: "/compass" },
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy", href: "/privacy-policy" },
      { label: "Terms", href: "/terms-of-service" },
    ]),
  },
];

export const DISCLAIMER =
  "VizCo acts as an insurance intermediary. Policies are underwritten by third-party insurers; VizCo does not underwrite or bear insurance risk. All coverage is subject to policy terms, conditions, limits and exclusions. Nothing on this site is an offer of insurance.";
