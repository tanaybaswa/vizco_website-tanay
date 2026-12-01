/**
 * What one HTML page tells us about a company: its name, words, links, images, icons and colours.
 * Pure: HTML and the page's URL in, plain data out. Everything here is untrusted text from a
 * stranger's site; it is only ever shown as text or used as an image or link we checked.
 */
import { parse, type HTMLElement } from "node-html-parser";

export type PageImage = { url: string; alt: string; og: boolean; width: number | null };
export type PageIcon = { url: string; size: number; apple: boolean };

export type ParsedPage = {
  url: string;
  title: string;
  description: string;
  siteName: string | null;
  orgName: string | null;
  orgLogo: string | null;
  logo: string | null;
  declaredColors: string[];
  cssColors: { color: string; weight: number }[];
  stylesheets: string[];
  icons: PageIcon[];
  images: PageImage[];
  links: { url: string; text: string }[];
  headings: string[];
  text: string;
};

const SKIP_IMAGE = /(^|[\W_])(icon|icons|logo|logos|avatar|sprite|pixel|badge|emoji|flag|favicon|spinner|loader|loading|tracking|placeholder|blank|spacer|1x1|captcha|gravatar)([\W_]|$)/i;

export const squash = (s: string) => s.replace(/\s+/g, " ").trim();

function abs(href: string | undefined | null, base: string): string | null {
  if (!href) return null;
  const h = href.trim();
  if (!h || h.startsWith("data:") || h.startsWith("javascript:") || h.startsWith("mailto:") || h.startsWith("tel:") || h.startsWith("#")) return null;
  try {
    const u = new URL(h, base);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

/** The largest candidate in a srcset, by its "w" or "x" descriptor. */
function largestInSrcset(srcset: string | undefined): { url: string; w: number | null } | null {
  if (!srcset) return null;
  let best: { url: string; w: number | null; score: number } | null = null;
  for (const part of srcset.split(/,\s+(?=\S)/)) {
    const [url, d] = part.trim().split(/\s+/);
    if (!url) continue;
    const n = d ? parseFloat(d) : 1;
    const score = d?.endsWith("w") ? n : n * 1000;
    if (!best || score > best.score) best = { url, w: d?.endsWith("w") ? n : null, score };
  }
  return best ? { url: best.url, w: best.w } : null;
}

function jsonLdOrg(root: HTMLElement): { name: string | null; logo: string | null } {
  for (const s of root.querySelectorAll('script[type="application/ld+json"]')) {
    let data: unknown;
    try {
      data = JSON.parse(s.rawText);
    } catch {
      continue;
    }
    const stack: unknown[] = [data];
    while (stack.length) {
      const node = stack.pop();
      if (Array.isArray(node)) {
        stack.push(...node);
        continue;
      }
      if (!node || typeof node !== "object") continue;
      const o = node as Record<string, unknown>;
      if (Array.isArray(o["@graph"])) stack.push(...(o["@graph"] as unknown[]));
      const type = ([] as unknown[]).concat(o["@type"] ?? []).map(String);
      if (type.some((t) => /Organization|Corporation|Company|Brand/i.test(t)) && typeof o.name === "string") {
        const logo = o.logo;
        const logoUrl = typeof logo === "string" ? logo : logo && typeof logo === "object" ? String((logo as Record<string, unknown>).url ?? "") : "";
        return { name: o.name, logo: logoUrl || null };
      }
    }
  }
  return { name: null, logo: null };
}

/** Colours in CSS text, with brand-like custom properties counted five times. */
export function colorsInCss(css: string): { color: string; weight: number }[] {
  const out: { color: string; weight: number }[] = [];
  const decl = /(--[\w-]+|[a-z-]+)\s*:\s*([^;{}]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = decl.exec(css))) {
    const prop = m[1].toLowerCase();
    const weight = /^--.*(brand|primary|accent|main|theme)/.test(prop) ? 5 : 1;
    for (const c of m[2].match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\([^)]*\)/gi) ?? []) out.push({ color: c, weight });
    if (out.length > 4000) break;
  }
  return out;
}

export function parsePage(html: string, pageUrl: string): ParsedPage {
  const root = parse(html, { comment: false });
  const meta = new Map<string, string>();
  for (const m of root.querySelectorAll("meta")) {
    const key = (m.getAttribute("property") ?? m.getAttribute("name") ?? m.getAttribute("itemprop") ?? "").toLowerCase();
    const content = m.getAttribute("content");
    if (key && content && !meta.has(key)) meta.set(key, content);
  }
  const base = abs(root.querySelector("base")?.getAttribute("href"), pageUrl) ?? pageUrl;
  const org = jsonLdOrg(root);

  const declaredColors = [
    ...root.querySelectorAll('meta[name="theme-color"]').map((m) => m.getAttribute("content") ?? ""),
    meta.get("msapplication-tilecolor") ?? "",
    ...root.querySelectorAll('link[rel="mask-icon"]').map((l) => l.getAttribute("color") ?? ""),
  ].filter(Boolean);

  const icons: PageIcon[] = [];
  const stylesheets: string[] = [];
  for (const l of root.querySelectorAll("link[rel]")) {
    const rel = (l.getAttribute("rel") ?? "").toLowerCase();
    const href = abs(l.getAttribute("href"), base);
    if (!href) continue;
    if (rel.split(/\s+/).includes("stylesheet")) stylesheets.push(href);
    if (rel.includes("icon") && !rel.includes("mask")) {
      const sizes = l.getAttribute("sizes") ?? "";
      const size = sizes === "any" ? 512 : Math.max(0, ...sizes.split(/\s+/).map((s) => parseInt(s, 10) || 0));
      icons.push({ url: href, size: size || (rel.includes("apple") ? 180 : 0), apple: rel.includes("apple") });
    }
  }

  let logo: string | null = null;
  const logoImg = root
    .querySelectorAll("header img, nav img, img")
    .find((i) => /logo/i.test(`${i.getAttribute("class") ?? ""} ${i.getAttribute("id") ?? ""} ${i.getAttribute("alt") ?? ""} ${i.getAttribute("src") ?? ""}`));
  if (logoImg) logo = abs(logoImg.getAttribute("src"), base);

  const images: PageImage[] = [];
  const seenImg = new Set<string>();
  const addImage = (raw: string | null | undefined, alt: string, og: boolean, width: number | null) => {
    const url = abs(raw, base);
    if (!url || seenImg.has(url)) return;
    const path = new URL(url).pathname.toLowerCase();
    if (!og && (SKIP_IMAGE.test(path) || SKIP_IMAGE.test(alt))) return;
    if (path.endsWith(".svg") || path.endsWith(".ico")) return;
    if (width !== null && width < 240) return;
    seenImg.add(url);
    images.push({ url, alt: squash(alt).slice(0, 140), og, width });
  };
  for (const k of ["og:image:secure_url", "og:image", "og:image:url", "twitter:image", "twitter:image:src"]) addImage(meta.get(k), "", true, null);
  for (const el of root.querySelectorAll("img, picture source")) {
    const alt = el.getAttribute("alt") ?? "";
    const set = largestInSrcset(el.getAttribute("srcset") ?? el.getAttribute("data-srcset"));
    const src = el.getAttribute("data-src") ?? el.getAttribute("data-lazy-src") ?? el.getAttribute("src");
    const width = parseInt(el.getAttribute("width") ?? "", 10);
    if (el.getAttribute("width") && width < 240) continue;
    addImage(set?.url ?? src, alt, false, set?.w ?? (Number.isFinite(width) ? width : null));
    if (images.length >= 40) break;
  }
  for (const el of root.querySelectorAll("[style]")) {
    const m = (el.getAttribute("style") ?? "").match(/background(?:-image)?\s*:[^;]*url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
    if (m) addImage(m[1], "", false, null);
    if (images.length >= 48) break;
  }

  const links: { url: string; text: string }[] = [];
  const seenLink = new Set<string>();
  for (const a of root.querySelectorAll("a[href]")) {
    const url = abs(a.getAttribute("href"), base);
    if (!url || seenLink.has(url)) continue;
    seenLink.add(url);
    links.push({ url, text: squash(a.text).slice(0, 80) });
    if (links.length >= 300) break;
  }

  const cssColors = [
    ...root.querySelectorAll("style").flatMap((s) => colorsInCss(s.rawText)),
    ...root.querySelectorAll("[style]").flatMap((el) => colorsInCss(el.getAttribute("style") ?? "")),
  ];

  for (const sel of ["script", "style", "noscript", "svg", "template", "iframe", "nav", "footer", "form", "[aria-hidden=true]"]) {
    for (const el of root.querySelectorAll(sel)) el.remove();
  }
  const body = root.querySelector("main") ?? root.querySelector("body") ?? root;
  const text = body.structuredText
    .split("\n")
    .map(squash)
    .filter((l) => l.length > 1)
    .join("\n")
    .slice(0, 12_000);
  const headings = body
    .querySelectorAll("h1, h2, h3")
    .map((h) => squash(h.text))
    .filter((h) => h.length > 2 && h.length < 160)
    .slice(0, 16);

  return {
    url: pageUrl,
    title: squash(meta.get("og:title") ?? root.querySelector("title")?.text ?? "").slice(0, 200),
    description: squash(meta.get("og:description") ?? meta.get("description") ?? meta.get("twitter:description") ?? "").slice(0, 400),
    siteName: meta.get("og:site_name") ? squash(meta.get("og:site_name")!).slice(0, 60) : meta.get("application-name") ? squash(meta.get("application-name")!).slice(0, 60) : null,
    orgName: org.name ? squash(org.name).slice(0, 60) : null,
    orgLogo: abs(org.logo, base),
    logo,
    declaredColors,
    cssColors,
    stylesheets,
    icons,
    images,
    links,
    headings,
    text,
  };
}

/** The company's name: what it calls itself in structured data, then its site name, then its title, then its domain. */
export function guessName(p: Pick<ParsedPage, "orgName" | "siteName" | "title">, domain: string): string {
  const label = domain.replace(/^www\./, "").split(".")[0];
  const fromDomain = label.charAt(0).toUpperCase() + label.slice(1);
  const near = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "").includes(label.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5));
  for (const c of [p.orgName, p.siteName]) if (c && c.length <= 40) return c;
  const parts = p.title.split(/\s+[|\-–—:·•]\s+/).map(squash).filter(Boolean);
  const match = parts.filter((x) => x.length <= 40 && near(x)).sort((a, b) => a.length - b.length)[0];
  return match ?? fromDomain;
}
