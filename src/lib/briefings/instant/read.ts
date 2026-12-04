/**
 * Reading a company's website, fast: the homepage, a few pages that say what it does, and its
 * brand: name, icon, colour and pictures. A pre-sales read, not research: a few seconds, a few
 * pages, nothing stored but what the briefing shows. Server only.
 */
import { pickBrandColor } from "./color.ts";
import { imageSize } from "./imagesize.ts";
import { FetchRefused, safeFetch } from "./net.ts";
import { colorsInCss, guessName, parsePage, type ParsedPage } from "./parse.ts";

export type SiteImage = { url: string; width: number; height: number };

export type SiteRead = {
  domain: string;
  /** The homepage we read, after redirects */
  home: string;
  name: string;
  description: string;
  icon: string | null;
  color: string | null;
  images: SiteImage[];
  pages: { url: string; title: string; headings: string[]; text: string }[];
};

export class SiteUnreachable extends Error {}

/** Pages worth reading after the homepage, best first. */
const WORTH = [
  [/\/(about|company|who-we-are|our-story)(\/|$)/, 6],
  [/\/(product|products|platform|solutions?|features|how-it-works)(\/|$)/, 5],
  [/\/(ai|agents?|copilot|assistant|intelligence|automation)(\/|$)/, 5],
  [/\/(security|trust|compliance|privacy-center)(\/|$)/, 3],
  [/\/(customers|case-studies|use-cases|industries)(\/|$)/, 2],
] as const;

const sameSite = (a: string, b: string) => a.replace(/^www\./, "") === b.replace(/^www\./, "");

/** One key per picture: image CDNs and resizers serve one image at many addresses. */
function imageKey(url: string): string {
  const u = new URL(url);
  const inner = u.searchParams.get("url") ?? u.searchParams.get("src");
  if (inner) return inner.split("?")[0];
  return `${u.hostname}${u.pathname}`;
}

function pickPages(home: ParsedPage, max: number): string[] {
  const host = new URL(home.url).hostname;
  const scored = new Map<string, number>();
  for (const l of home.links) {
    const u = new URL(l.url);
    if (!sameSite(u.hostname, host) || u.search || u.pathname === "/" || u.pathname.split("/").length > 4) continue;
    if (/\.(pdf|png|jpe?g|gif|svg|zip|mp4)$/i.test(u.pathname) || /\/(blog|news|careers|jobs|legal|terms|login|signin|signup)(\/|$)/i.test(u.pathname)) continue;
    const path = u.pathname.toLowerCase();
    const score = Math.max(0, ...WORTH.map(([re, s]) => (re.test(path) ? s : 0)));
    if (score > (scored.get(u.toString()) ?? 0)) scored.set(u.toString(), score);
  }
  const chosen: string[] = [];
  const kinds = new Set<number>();
  for (const [url] of [...scored].sort((a, b) => b[1] - a[1])) {
    if (chosen.length >= max) break;
    // One page of each kind, so three "product" pages don't crowd out the about page
    const kind = WORTH.findIndex(([re]) => re.test(new URL(url).pathname.toLowerCase()));
    if (kinds.has(kind)) continue;
    kinds.add(kind);
    chosen.push(url);
  }
  return chosen;
}

async function getHtml(url: string, timeoutMs: number): Promise<ParsedPage | null> {
  try {
    const r = await safeFetch(url, { timeoutMs, maxBytes: 1_500_000 });
    if (r.status < 200 || r.status >= 300) return null;
    if (r.type && !r.type.includes("html") && !r.type.includes("xml")) return null;
    return parsePage(r.body.toString("utf8"), r.url);
  } catch {
    return null;
  }
}

async function probeImage(url: string): Promise<SiteImage | null> {
  try {
    const r = await safeFetch(url, { timeoutMs: 3_500, maxBytes: 160_000, accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8" });
    if (r.status < 200 || r.status >= 300) return null;
    const size = imageSize(r.body);
    if (!size) return null;
    const ratio = size.width / size.height;
    if (size.width < 360 || size.height < 200 || ratio < 0.6 || ratio > 3.6) return null;
    return { url: r.url, width: size.width, height: size.height };
  } catch {
    return null;
  }
}

async function probeIcon(url: string): Promise<boolean> {
  try {
    const r = await safeFetch(url, { timeoutMs: 3_000, maxBytes: 120_000, accept: "image/*" });
    if (r.status < 200 || r.status >= 300) return false;
    if (r.type.includes("svg")) return true;
    const size = imageSize(r.body);
    return !!size && size.width >= 48;
  } catch {
    return false;
  }
}

/** The homepage at the first of these that answers with HTML. */
async function readHome(domain: string): Promise<ParsedPage> {
  const tries = [`https://${domain}/`, `https://www.${domain}/`, `http://${domain}/`];
  let refused = false;
  for (const url of tries) {
    try {
      const r = await safeFetch(url, { timeoutMs: 6_000, maxBytes: 2_000_000 });
      if (r.status >= 200 && r.status < 300 && (!r.type || r.type.includes("html"))) {
        const p = parsePage(r.body.toString("utf8"), r.url);
        if (p.text.length > 40 || p.title) return p;
      }
    } catch (e) {
      if (e instanceof FetchRefused) refused = true;
    }
  }
  throw new SiteUnreachable(refused ? `${domain} isn't a public website we can read.` : `We couldn't reach ${domain}'s website.`);
}

export type ReadProgress =
  | { kind: "home"; title: string; url: string }
  | { kind: "pages"; urls: string[] }
  | { kind: "brand"; name: string; icon: string | null; color: string | null; images: SiteImage[] };

export async function readSite(domain: string, progress: (p: ReadProgress) => void = () => {}): Promise<SiteRead> {
  const home = await readHome(domain);
  const name = guessName(home, domain);
  progress({ kind: "home", title: home.title || name, url: home.url });

  const subUrls = pickPages(home, 3);
  progress({ kind: "pages", urls: subUrls });

  const iconCandidates = [
    ...home.icons.filter((i) => i.apple).sort((a, b) => b.size - a.size),
    ...home.icons.filter((i) => !i.apple && (i.size >= 64 || i.url.endsWith(".svg"))).sort((a, b) => b.size - a.size),
    { url: new URL("/apple-touch-icon.png", home.url).toString(), size: 180, apple: true },
  ]
    .map((i) => i.url)
    .filter((u, i, a) => a.indexOf(u) === i)
    .slice(0, 4);

  const [subPages, icon, color] = await Promise.all([
    Promise.all(subUrls.map((u) => getHtml(u, 5_000))),
    (async () => {
      for (const u of iconCandidates) if (await probeIcon(u)) return u;
      return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(new URL(home.url).hostname)}&sz=128`;
    })(),
    (async () => {
      const found = pickBrandColor(home.declaredColors, home.cssColors);
      if (found || !home.stylesheets.length) return found;
      try {
        const r = await safeFetch(home.stylesheets[0], { timeoutMs: 3_000, maxBytes: 600_000, accept: "text/css,*/*;q=0.1" });
        return r.status === 200 ? pickBrandColor([], colorsInCss(r.body.toString("utf8"))) : null;
      } catch {
        return null;
      }
    })(),
  ]);
  const pages = [home, ...subPages.filter((p): p is ParsedPage => !!p)];

  const candidates = pages
    .flatMap((p, i) => (i === 0 ? p.images : p.images.slice(0, 4)))
    .filter((img, i, all) => all.findIndex((x) => imageKey(x.url) === imageKey(img.url)) === i)
    .slice(0, 16);
  const probed = await Promise.all(candidates.map((c) => probeImage(c.url)));
  const images = probed
    .filter((x): x is SiteImage => !!x)
    .filter((x, i, all) => all.findIndex((y) => imageKey(y.url) === imageKey(x.url)) === i)
    .slice(0, 10);

  progress({ kind: "brand", name, icon, color, images });

  return {
    domain,
    home: home.url,
    name,
    description: home.description || pages.find((p) => p.description)?.description || "",
    icon,
    color,
    images,
    pages: pages.map((p) => ({ url: p.url, title: p.title, headings: p.headings, text: p.text })),
  };
}
