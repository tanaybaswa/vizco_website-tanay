import type { CSSProperties, ReactNode } from "react";
import Wordmark from "@/components/Wordmark";
import BrandImg from "./BrandImg";
import type { InstantBriefing } from "@/lib/briefings/instant/types";

type Tile = { kind: "image"; src: string } | { kind: "icon" } | { kind: "name" } | { kind: "domain" } | { kind: "blank" };

/**
 * The tiles for one row of the wall: the company's pictures, with its icon, name and domain in
 * between. Few pictures are repeated, the way a wall of photos repeats; none gives a wall of
 * brand tiles, which still reads as theirs.
 */
function tiles(images: string[], n: number, row: number): Tile[] {
  const brand: Tile[] = [{ kind: "icon" }, { kind: "name" }, { kind: "domain" }];
  const out: Tile[] = [];
  let b = row;
  let img = row * 3;
  for (let i = 0; i < n; i++) {
    const slot = (i + row * 2) % 5;
    if (!images.length || slot === 2) {
      out.push(images.length || i % 2 === 0 ? brand[b++ % brand.length] : { kind: "blank" });
    } else {
      out.push({ kind: "image", src: images[img++ % images.length] });
    }
  }
  return out;
}

function Icon({ b, className = "" }: { b: InstantBriefing; className?: string }) {
  return (
    <span className={`relative flex items-center justify-center overflow-hidden bg-white ${className}`}>
      <span aria-hidden className="font-display text-[1.25em] leading-none text-[#0a0a0a]">
        {b.brand.name.charAt(0)}
      </span>
      {b.brand.icon ? <BrandImg src={b.brand.icon} className="absolute inset-0 h-full w-full bg-white object-contain p-[12%]" /> : null}
    </span>
  );
}

function TileBody({ t, b }: { t: Tile; b: InstantBriefing }): ReactNode {
  switch (t.kind) {
    case "image":
      return <BrandImg src={t.src} />;
    case "icon":
      return (
        <span className="absolute inset-0 flex items-center justify-center" style={{ background: "var(--brand)" }}>
          <Icon b={b} className="h-14 w-14 rounded-xl text-[1.75rem] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.5)]" />
        </span>
      );
    case "name":
      return (
        <span className="absolute inset-0 flex items-end p-4" style={{ background: "#f4f4f1" }}>
          <span className="font-display text-[1.625rem] leading-[0.95] tracking-[-0.04em] text-[#0a0a0a]">{b.brand.name}</span>
        </span>
      );
    case "domain":
      return (
        <span className="absolute inset-0 flex flex-col justify-between p-4">
          <span aria-hidden className="h-2 w-2" style={{ background: "var(--brand)" }} />
          <span className="font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-white/70">{b.domain}</span>
        </span>
      );
    default:
      return <span className="grid-texture absolute inset-0 opacity-60" />;
  }
}

/** A concave wall: tiles turn toward the middle and come forward at the edges. */
function Row({ row, b, images, top }: { row: number; b: InstantBriefing; images: string[]; top: string }) {
  const n = 15;
  const mid = (n - 1) / 2 + (row ? 0.5 : 0);
  return (
    <div className="wall-row" style={{ top }}>
      {tiles(images, n, row).map((t, i) => {
        const off = i - mid;
        const style = {
          transform: `rotateY(${(-off * 4.5).toFixed(1)}deg) translateZ(${(Math.abs(off) * 15).toFixed(0)}px)`,
          ["--d" as string]: `${120 + Math.abs(off) * 70 + row * 90}ms`,
        } as CSSProperties;
        return (
          <div key={i} className="wall-tile wall-in" style={{ ...style, ["--from" as string]: `${style.transform} translateY(18px)` }}>
            <TileBody t={t} b={b} />
          </div>
        );
      })}
    </div>
  );
}

/**
 * The cover: the company's wall with the product named as theirs, the way the reader would
 * name it, and who it's from.
 */
export default function Cover({ b, first }: { b: InstantBriefing; first: string | null }) {
  const images = b.brand.images.map((i) => i.url);
  const partner = b.copy.audience === "partner";
  return (
    <div className="relative isolate h-[19rem] overflow-hidden bg-[#0a0a0a] text-white [--tile-h:7.25rem] [--tile-w:8.5rem] sm:h-[25rem] sm:[--tile-h:9.5rem] sm:[--tile-w:11rem]">
      <div className="wall" aria-hidden>
        <Row row={0} b={b} images={images} top="-2.75rem" />
        <Row row={1} b={b} images={images} top="calc(var(--tile-h) - 2rem)" />
      </div>
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(10,10,10,0.05)_0%,rgba(10,10,10,0.35)_38%,rgba(10,10,10,0.92)_68%,#0a0a0a_100%)]" />
      <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 p-6 sm:p-10">
        <div className="anim-in" style={{ animationDelay: "500ms" }}>
          <p className="font-display text-[2.5rem] leading-[0.95] tracking-[-0.045em] sm:text-[4rem]">
            {b.brand.name} {partner ? "AI evidence" : "AI cover"}
          </p>
          <p className="mt-3 flex items-center gap-2.5 text-[0.9375rem] text-white/60 sm:text-base">
            {partner ? "Powered by" : "Arranged by"} <Wordmark tone="light" href={null} className="!text-[0.9375rem]" />
          </p>
        </div>
        <p className="anim-in font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-white/50" style={{ animationDelay: "650ms" }}>
          {first ? `For ${first} · ` : ""}
          {b.domain}
        </p>
      </div>
    </div>
  );
}

export { Icon as BrandIcon };
