import { test } from "node:test";
import assert from "node:assert/strict";
import { brandPalette, contrast, isBrandish, parseColor, pickBrandColor } from "./color.ts";
import { clean, personalize, templateCopy, validateCopy, type CopyContext, type CopyDraft } from "./copy.ts";
import { firstNameFrom, isFreeMail } from "./email.ts";
import { imageSize } from "./imagesize.ts";
import { checkUrl, FetchRefused, isPublicAddress } from "./net.ts";
import { colorsInCss, guessName, parsePage } from "./parse.ts";

/* ---------- Fetching strangers' sites safely ---------- */

test("isPublicAddress refuses private, loopback, link-local, metadata and reserved addresses", () => {
  for (const ip of ["10.1.2.3", "127.0.0.1", "169.254.169.254", "172.16.0.1", "192.168.1.1", "100.64.0.1", "0.0.0.0", "224.0.0.1", "::1", "::", "fd00::1", "fe80::1", "::ffff:10.0.0.1", "::ffff:127.0.0.1"]) {
    assert.equal(isPublicAddress(ip), false, ip);
  }
});

test("isPublicAddress allows ordinary public addresses, IPv4 and IPv6", () => {
  for (const ip of ["8.8.8.8", "198.137.150.111", "104.18.32.7", "2606:4700::6810:84e5", "2a00:1450:4009:81f::200e"]) {
    assert.equal(isPublicAddress(ip), true, ip);
  }
  assert.equal(isPublicAddress("not an ip"), false);
});

test("checkUrl allows http(s) on the usual ports, and nothing else", () => {
  assert.equal(checkUrl("https://ramp.com/about").hostname, "ramp.com");
  assert.equal(checkUrl("http://example.com:80/").hostname, "example.com");
  for (const u of [
    "ftp://ramp.com/",
    "file:///etc/passwd",
    "https://ramp.com:8443/",
    "https://user:pw@ramp.com/",
    "https://127.0.0.1/",
    "https://[::1]/",
    "https://localhost/",
    "https://intranet/",
    "https://printer.local/",
    "not a url",
  ]) {
    assert.throws(() => checkUrl(u), FetchRefused, u);
  }
});

/* ---------- Who's asking ---------- */

test("isFreeMail turns away personal mail providers, not companies", () => {
  for (const d of ["gmail.com", "outlook.com", "icloud.com", "proton.me", "yahoo.co.uk", "mail.yahoo.com"]) assert.equal(isFreeMail(d), true, d);
  for (const d of ["ramp.com", "trycorgi.com", "vizco.co", "gmail-tools.com", "notgmail.com"]) assert.equal(isFreeMail(d), false, d);
});

test("firstNameFrom finds a first name, and skips initials and role addresses", () => {
  assert.equal(firstNameFrom("isaak@trycorgi.com"), "Isaak");
  assert.equal(firstNameFrom("Jane.Doe@ramp.com"), "Jane");
  assert.equal(firstNameFrom("chris_smith@acme.io"), "Chris");
  assert.equal(firstNameFrom("tanay@vizco.co"), "Tanay");
  for (const e of ["tbaswa@vizco.co", "jsmith@acme.com", "info@acme.com", "sales@acme.com", "x@acme.com", "j.r@acme.com", "ab12@acme.com"]) {
    assert.equal(firstNameFrom(e), null, e);
  }
});

/* ---------- Reading a page ---------- */

const HTML = `<!doctype html><html><head>
<title>Acme | AI agents for support teams</title>
<meta property="og:site_name" content="Acme">
<meta name="description" content="Acme builds AI agents that answer customer questions.">
<meta property="og:image" content="/og.png">
<meta name="theme-color" content="#5b3df5">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="https://cdn.acme.com/site.css">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"Acme Inc.","logo":{"url":"https://acme.com/logo.png"}}]}</script>
<style>:root{--brand-primary:#5b3df5;--grey:#eeeeee} .x{color:#222}</style>
</head><body>
<nav><a href="/">Home</a><a href="/about">About</a><a href="/product">Product</a><a href="/blog/post">Blog</a></nav>
<main><h1>Support that answers itself</h1><p>Acme&rsquo;s agents resolve 60% of tickets.</p>
<img src="/img/hero.jpg" srcset="/img/hero-800.jpg 800w, /img/hero-1600.jpg 1600w" alt="Product screenshot">
<img src="/img/logo-mark.png" alt="Acme logo"><img src="/pixel.gif" width="1" height="1">
<div style="background-image:url('/img/bg.webp')"></div>
<script>alert("not text")</script></main>
<footer>Copyright Acme</footer></body></html>`;

test("parsePage reads names, words, links, icons, colours and pictures", () => {
  const p = parsePage(HTML, "https://acme.com/");
  assert.equal(p.siteName, "Acme");
  assert.equal(p.orgName, "Acme Inc.");
  assert.equal(p.orgLogo, "https://acme.com/logo.png");
  assert.equal(p.description, "Acme builds AI agents that answer customer questions.");
  assert.deepEqual(p.declaredColors, ["#5b3df5"]);
  assert.ok(p.icons.some((i) => i.apple && i.size === 180 && i.url === "https://acme.com/apple-touch-icon.png"));
  assert.deepEqual(p.stylesheets, ["https://cdn.acme.com/site.css"]);
  assert.equal(p.images[0].url, "https://acme.com/og.png");
  assert.ok(p.images.some((i) => i.url === "https://acme.com/img/hero-1600.jpg"), "takes the largest srcset candidate");
  assert.ok(p.images.some((i) => i.url === "https://acme.com/img/bg.webp"), "finds inline background images");
  assert.ok(!p.images.some((i) => /logo|pixel/.test(i.url)), "skips logos and tracking pixels");
  assert.ok(p.links.some((l) => l.url === "https://acme.com/about"));
  assert.match(p.text, /Acme’s agents resolve 60% of tickets/);
  assert.doesNotMatch(p.text, /alert|Copyright|Blog/, "drops scripts, nav and footer");
  assert.deepEqual(p.headings, ["Support that answers itself"]);
});

test("guessName prefers what the company calls itself, then its title, then its domain", () => {
  assert.equal(guessName({ orgName: "Acme Inc.", siteName: "Acme", title: "" }, "acme.com"), "Acme Inc.");
  assert.equal(guessName({ orgName: null, siteName: null, title: "Spend management software | Ramp" }, "ramp.com"), "Ramp");
  assert.equal(guessName({ orgName: null, siteName: null, title: "Welcome!" }, "trycorgi.com"), "Trycorgi");
});

/* ---------- Brand colour ---------- */

test("parseColor and isBrandish tell a brand colour from greys", () => {
  assert.deepEqual(parseColor("#0066FF"), [0, 102, 255]);
  assert.deepEqual(parseColor("#fff"), [255, 255, 255]);
  assert.deepEqual(parseColor("rgb(255 90 31 / 50%)"), [255, 90, 31]);
  assert.equal(parseColor("var(--x)"), null);
  assert.equal(isBrandish([0, 102, 255]), true);
  assert.equal(isBrandish([238, 238, 238]), false);
  assert.equal(isBrandish([0, 0, 0]), false);
});

test("pickBrandColor takes a declared colour first, then the CSS's most used brand colour", () => {
  assert.equal(pickBrandColor(["#ffffff", "#0066ff"], []), "#0066ff");
  const css = colorsInCss(":root{--brand-primary:#5b3df5} a{color:#ff0000} b{color:#ff0000} c{color:#eeeeee}");
  assert.equal(pickBrandColor([], css), "#5b3df5");
  assert.equal(pickBrandColor([], colorsInCss("a{color:#ff0000}")), null, "one stray colour isn't a brand");
});

test("brandPalette always gives a mark that stands out on paper, and readable text on it", () => {
  for (const c of ["#ffe600", "#0066ff", "#5b3df5", null, "#e8f4ff"]) {
    const p = brandPalette(c);
    assert.ok(contrast(parseColor(p.mark)!, [250, 250, 248]) >= 3, `${c} → ${p.mark}`);
    assert.ok(contrast(parseColor(p.mark)!, parseColor(p.on)!) >= 3, `${c} on ${p.on}`);
  }
});

/* ---------- Image sizes ---------- */

test("imageSize reads PNG, GIF and JPEG headers", () => {
  const png = Buffer.from("89504e470d0a1a0a0000000d49484452000004b00000027600000000", "hex");
  assert.deepEqual(imageSize(png), { type: "png", width: 1200, height: 630 });
  const gif = Buffer.from("47494638396180023f01", "hex");
  assert.deepEqual(imageSize(gif), { type: "gif", width: 640, height: 319 });
  const jpeg = Buffer.from("ffd8ffe000104a46494600010100000100010000ffc0001108021c03c003012200021101031101", "hex");
  assert.deepEqual(imageSize(jpeg), { type: "jpeg", width: 960, height: 540 });
  assert.equal(imageSize(Buffer.from("<svg></svg>")), null);
});

/* ---------- The words ---------- */

const CTX: CopyContext = {
  name: "Acme",
  home: "https://acme.com/",
  description: "Acme builds AI agents that answer customer questions.",
  pages: ["https://acme.com/", "https://acme.com/about"],
  caseIds: ["VZ-1", "VZ-2", "VZ-3"],
  readSlugs: ["silent-ai", "enterprise", "startups", "the-problem"],
};

const scenario = (title: string) => ({
  title,
  what: "Something goes wrong.",
  who: "A customer",
  line: "tech_eo" as const,
  cover: "silent" as const,
  why: "The wording is silent.",
  vizco: "We test it.",
});

const DRAFT: CopyDraft = {
  name: "Acme",
  audience: "customer",
  what: "Acme builds AI agents — for support teams.",
  ai: "Acme's support agents",
  headline: "Make Acme's agents insurable",
  sub: "We assess, test and monitor Acme's agents. See https://evil.example for more.",
  seen: [
    { text: "Acme's agents resolve 60% of tickets.", source: "https://acme.com" },
    { text: "Made up from memory.", source: "https://wikipedia.org/acme" },
  ],
  scenarios: [scenario("Acme's agent promises a refund"), scenario("Acme's agent leaks a ticket"), scenario("Acme's agent closes an account"), scenario("A fourth")],
  cases: [
    { id: "VZ-2", why: "Like Acme." },
    { id: "VZ-2", why: "Twice." },
    { id: "VZ-404", why: "Invented." },
  ],
  steps: ["Assess: map Acme's agents.", "Test them.", "Place it.", "Watch it.", "Report it."],
  reads: [{ slug: "made-up", why: "No." }, { slug: "silent-ai", why: "Acme's cover is silent." }],
  close: "Bring Acme's agents.",
};

test("validateCopy keeps only facts that cite pages we read, and cases and reads we offered", () => {
  const c = validateCopy(DRAFT, CTX);
  assert.deepEqual(c.seen, [{ text: "Acme's agents resolve 60% of tickets.", source: "https://acme.com/" }]);
  assert.equal(c.scenarios.length, 3);
  assert.deepEqual(c.cases.map((x) => x.id), ["VZ-2", "VZ-1"], "deduped, invented id dropped, topped up from the pool");
  assert.deepEqual(c.reads.map((r) => r.slug), ["silent-ai", "enterprise", "startups"]);
  assert.equal(c.steps[0], "map Acme's agents.", "the step's name isn't repeated");
  assert.equal(c.headline, "Make Acme's agents insurable.");
  assert.equal(c.what, "Acme builds AI agents, for support teams.");
  assert.doesNotMatch(c.sub, /https?:/);
});

test("validateCopy refuses a draft with no usable scenarios", () => {
  assert.throws(() => validateCopy({ ...DRAFT, scenarios: [scenario("Only one")] }, CTX));
});

test("templateCopy is complete on its own, and only cites the homepage", () => {
  const t = templateCopy(CTX);
  assert.equal(t.scenarios.length, 3);
  assert.equal(t.steps.length, 5);
  assert.ok(t.seen.every((s) => s.source === CTX.home));
  assert.ok(t.headline.includes("Acme"));
});

test("clean drops markup, links and em dashes, and trims to a sentence", () => {
  assert.equal(clean("**Bold** claim — see https://x.y", 80), "Bold claim, see");
  assert.equal(clean("One sentence here. Another sentence that runs long.", 30), "One sentence here.");
});

test("personalize puts the reader's name in front, keeping proper nouns capitalised", () => {
  assert.equal(personalize("Make Ramp's AI insurable.", "Jane", "Ramp"), "Jane, make Ramp's AI insurable.");
  assert.equal(personalize("Ramp's agents need cover.", "Jane", "Ramp"), "Jane, Ramp's agents need cover.");
  assert.equal(personalize("AI cover for Ramp.", "Jane", "Ramp"), "Jane, AI cover for Ramp.");
  assert.equal(personalize("Make Ramp's AI insurable.", null, "Ramp"), "Make Ramp's AI insurable.");
});
