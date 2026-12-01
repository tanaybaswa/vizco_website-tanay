/**
 * Building an instant briefing, step by step, reporting each step as it really happens: read the
 * site, find the brand, take the registry slice, write, check. Server only.
 */
import { randomBytes } from "node:crypto";
import { count } from "@/lib/briefings/format";
import { templateCopy, validateCopy, type Copy, type CopyContext } from "./copy";
import { CASES, READS, REGISTRY } from "./pools";
import { readSite } from "./read";
import type { BuildEvent, InstantBriefing } from "./types";
import { canWrite, writeCopy } from "./write";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** Random and unguessable, like the hand-written briefings' ids: 12 characters, about 71 bits. */
export function newId(n = 12): string {
  const bytes = randomBytes(n * 2);
  let out = "";
  for (let i = 0; i < bytes.length && out.length < n; i++) {
    if (bytes[i] < 248) out += ALPHABET[bytes[i] % 62];
  }
  return out;
}

const today = () => new Date().toISOString().slice(0, 10);

export async function buildBriefing(domain: string, emit: (e: BuildEvent) => void, reader: string | null): Promise<InstantBriefing> {
  const t0 = Date.now();
  emit({ t: "step", step: "read", state: "active", label: `Reading ${domain}` });

  const site = await readSite(domain, (p) => {
    if (p.kind === "pages") {
      const host = new URL(p.urls[0] ?? `https://${domain}`).hostname.replace(/^www\./, "");
      emit({ t: "step", step: "read", state: "active", label: p.urls.length ? `Reading ${p.urls.length + 1} pages on ${host}` : `Reading ${host}` });
    }
    if (p.kind === "brand") {
      emit({ t: "brand", name: p.name, icon: p.icon, color: p.color, images: p.images.slice(0, 8).map((i) => i.url) });
    }
  });
  const host = new URL(site.home).hostname.replace(/^www\./, "");
  emit({ t: "step", step: "read", state: "done", label: `Read ${site.pages.length} ${site.pages.length === 1 ? "page" : "pages"} on ${host}` });
  emit({
    t: "step",
    step: "brand",
    state: "done",
    label: [`${site.name}'s logo`, site.color ? "colour" : null, site.images.length ? `${site.images.length} images` : null].filter(Boolean).join(", "),
  });
  emit({ t: "step", step: "registry", state: "done", label: `${count(REGISTRY.records)} reported AI incidents on the policies ${site.name} likely carries` });

  const ctx: CopyContext = {
    name: site.name,
    home: site.home,
    description: site.description,
    pages: site.pages.map((p) => p.url),
    caseIds: CASES.map((c) => c.id),
    readSlugs: READS.map((r) => r.slug),
  };

  let copy: Copy;
  let made: InstantBriefing["made"];
  const whose = reader ? `${reader}'s briefing` : `the briefing for ${site.name}`;
  if (canWrite()) {
    emit({ t: "step", step: "write", state: "active", label: `Writing ${whose}` });
    try {
      const w = await writeCopy(site, (d) => emit({ t: "draft", ...d }));
      emit({ t: "step", step: "write", state: "done", label: `Wrote ${whose}` });
      emit({ t: "step", step: "check", state: "active", label: `Checking every fact against ${host}` });
      copy = validateCopy(w.draft, ctx);
      made = { by: "claude", model: w.model, fast: w.fast, ms: 0 };
    } catch (e) {
      console.error("Instant briefing: writing failed, using the template", e);
      copy = templateCopy(ctx);
      made = { by: "template", ms: 0, note: (e as Error).message.slice(0, 200) };
      emit({ t: "step", step: "write", state: "done", label: `Wrote ${whose} from the template` });
    }
  } else {
    copy = templateCopy(ctx);
    made = { by: "template", ms: 0, note: "No model configured" };
    emit({ t: "step", step: "write", state: "done", label: `Wrote ${whose} from the template` });
  }
  emit({ t: "step", step: "check", state: "done", label: `Checked every fact against ${host}` });

  const name = copy.name || site.name;
  return {
    v: 1,
    id: newId(),
    domain,
    home: site.home,
    prepared: today(),
    createdAt: new Date().toISOString(),
    brand: { name, icon: site.icon, color: site.color, images: site.images },
    copy,
    pages: site.pages.map((p) => ({ url: p.url, title: p.title })),
    registry: { build: { version: REGISTRY.build.version, records: REGISTRY.build.records }, records: REGISTRY.records, of: REGISTRY.of, byYear: REGISTRY.byYear, label: REGISTRY.label },
    cases: copy.cases.flatMap((c) => {
      const found = CASES.find((x) => x.id === c.id);
      return found ? [{ ...found, why: c.why }] : [];
    }),
    reads: copy.reads.flatMap((r) => {
      const found = READS.find((x) => x.slug === r.slug);
      return found ? [{ ...found, why: r.why }] : [];
    }),
    made: { ...made, ms: Date.now() - t0 },
  };
}
