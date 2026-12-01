import { validateSnapshot, type RegistrySnapshot } from "@/lib/briefings/snapshot";
import type { Briefing } from "./types";
import { briefing as corgi } from "./corgi";
import corgiRegistry from "./corgi.registry.json";

/**
 * Every briefing, with its registry snapshot. To add one: write <slug>.ts beside these, run
 * `npm run briefing:registry -- <slug>`, review both, and list them here. Snapshots are checked
 * when the site builds, so a missing case or a clash below fails the build, not the page.
 */
export type BriefingEntry = { briefing: Briefing; registry: RegistrySnapshot };

const ENTRIES: BriefingEntry[] = [{ briefing: corgi, registry: validateSnapshot(corgiRegistry, corgi.registry.cases.map((c) => c.id)) }];

const seen = new Set<string>();
for (const { briefing: b } of ENTRIES) {
  for (const key of [`id:${b.id}`, ...b.domains.map((d) => `domain:${d}`)]) {
    if (seen.has(key)) throw new Error(`Two briefings share ${key}`);
    seen.add(key);
  }
}

export const BRIEFINGS: Briefing[] = ENTRIES.map((e) => e.briefing);

export function briefingById(id: string): BriefingEntry | null {
  return ENTRIES.find((e) => e.briefing.id === id) ?? null;
}
