"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { ChevronDown, Plus } from "lucide-react";
import Wordmark from "@/components/Wordmark";
import { Label, SwapArrow } from "@/components/ui";
import { EXPOSURE_GROUPS } from "@/content/exposures";
import { INSIGHTS } from "@/content/insights";
import {
  BOOKING_URL,
  CHECKER_PROMO,
  LOGIN_URL,
  MENUS,
  NAV,
  NAV_AUDIENCES,
  PROMO,
  type MenuCard,
  type MenuKey,
  type MenuLink,
  type NavItem,
} from "@/content/site";
import { STAGE_EVENT } from "@/lib/compass/events";
import { COMPASS_ENABLED } from "@/lib/flags";

const STRIP = "2.25rem"; // announcement strip height (h-9)
const PANEL_ID = "nav-panel";
const EASE = "cubic-bezier(0.16,1,0.3,1)";
const pad = (n: number) => String(n).padStart(2, "0");
const STRIP_CLS = "group flex h-9 items-center justify-center gap-3 bg-cream px-4 text-[0.8125rem] tracking-[-0.005em] text-ink";

/** A small "New" tag: the signal colour as a block, like the label squares. */
function NavBadge({ children }: { children: string }) {
  return (
    <span className="inline-flex h-[1.125rem] shrink-0 items-center bg-signal px-1.5 font-mono text-[0.5625rem] font-medium uppercase leading-none tracking-[0.12em] text-signal-ink">
      {children}
    </span>
  );
}

/** The strip's message: the headline, and on wider screens a second line after a rule */
function StripText({ label, more }: { label: string; more: string }) {
  return (
    <>
      <span className="truncate font-medium">{label}</span>
      <span aria-hidden className="hidden h-3 w-px shrink-0 bg-ink/25 sm:block" />
      <span className="link-draw hidden shrink-0 pb-px text-ink/70 transition-colors group-hover:text-ink sm:inline">{more}</span>
    </>
  );
}

function isActive(pathname: string, item: NavItem) {
  return [item.href, ...(item.also ?? [])]
    .filter((h) => !h.includes("#"))
    .some((h) => pathname === h || (h !== "/" && pathname.startsWith(`${h}/`)));
}

const order = (key: MenuKey) => NAV.findIndex((n) => n.menu === key);

export default function SiteHeader() {
  const pathname = usePathname();
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // While the Compass is playing, the strip tucks away so the game gets the full screen.
  const [playing, setPlaying] = useState(false);
  // The open desktop menu, and the last one opened, which stays rendered while the panel closes
  const [menu, setMenu] = useState<MenuKey | null>(null);
  const [shown, setShown] = useState<MenuKey | null>(null);
  const [dir, setDir] = useState(0);
  const [height, setHeight] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [ind, setInd] = useState({ x: 0, w: 0, on: false, snap: true });

  const menuRef = useRef<MenuKey | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const toggles = useRef<Partial<Record<MenuKey, HTMLButtonElement | null>>>({});
  const content = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);

  const show = useCallback((key: MenuKey | null) => {
    clearTimeout(timer.current);
    const prev = menuRef.current;
    if (key === prev) return;
    menuRef.current = key;
    if (key) {
      setDir(prev ? Math.sign(order(key) - order(prev)) : 0);
      setShown(key);
    }
    setMenu(key);
  }, []);

  // Hover intent: a short wait before opening from closed or closing, none when moving between menus
  const showLater = (key: MenuKey | null, ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => show(key), ms);
  };

  useEffect(() => {
    setMobile(false);
    show(null);
  }, [pathname, show]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const on = (e: Event) => {
      const next = Boolean((e as CustomEvent<boolean>).detail);
      setPlaying(next);
      if (next) show(null);
    };
    window.addEventListener(STAGE_EVENT, on);
    return () => window.removeEventListener(STAGE_EVENT, on);
  }, [show]);

  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobile]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const open = menuRef.current;
      if (open) {
        show(null);
        toggles.current[open]?.focus();
      }
      setMobile(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [show]);

  useEffect(() => () => clearTimeout(timer.current), []);

  // The panel animates to the height of whatever it holds
  useEffect(() => {
    const el = content.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The hover block sits on the hovered item, or on the open menu's item
  const openIdx = menu ? order(menu) : -1;
  const target = hover ?? (openIdx >= 0 ? openIdx : null);
  useEffect(() => {
    const el = target === null ? null : items.current[target];
    setInd((p) => (el ? { x: el.offsetLeft, w: el.offsetWidth, on: true, snap: !p.on } : { ...p, on: false }));
  }, [target]);

  const focusables = () => Array.from(content.current?.querySelectorAll<HTMLElement>("a[href], button") ?? []);

  // Keyboard: Tab from an open menu's toggle goes into the panel, and out of the panel to the next item
  const onToggleKey = (e: ReactKeyboardEvent, key: MenuKey) => {
    if (e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey && menuRef.current === key)) {
      e.preventDefault();
      show(key);
      requestAnimationFrame(() => focusables()[0]?.focus());
    }
  };
  const onPanelKey = (e: ReactKeyboardEvent) => {
    const key = menuRef.current;
    const list = focusables();
    if (e.key !== "Tab" || !key || !list.length) return;
    const i = list.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey && i === 0) {
      e.preventDefault();
      toggles.current[key]?.focus();
    } else if (!e.shiftKey && i === list.length - 1) {
      e.preventDefault();
      const next = items.current[order(key) + 1]?.querySelector<HTMLElement>("a") ?? actions.current?.querySelector<HTMLElement>("a");
      show(null);
      next?.focus();
    }
  };

  const compact = (scrolled || playing) && !mobile;
  const bar = menu
    ? "border-line-dark bg-surface"
    : compact
      ? "border-line-dark bg-ink/80 shadow-[0_8px_30px_-18px_rgba(10,10,10,0.25)] backdrop-blur-xl backdrop-saturate-150"
      : "border-transparent bg-ink";

  return (
    <>
      {/* Dims the page under an open menu */}
      <div
        aria-hidden
        onClick={() => show(null)}
        className={`fixed inset-0 z-40 hidden bg-[rgba(10,10,10,0.1)] transition-opacity duration-500 xl:block ${menu ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      <header
        className="fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ transform: compact ? `translateY(-${STRIP})` : "none" }}
        onClick={(e) => {
          if ((e.target as Element).closest("a")) {
            show(null);
            setMobile(false);
          }
        }}
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) show(null);
        }}
      >
        {/* Announcement strip: the Compass while it's new, the free check on the Compass itself
            or while the Compass is switched off */}
        {!COMPASS_ENABLED || pathname.startsWith(PROMO.href) ? (
          <a href={CHECKER_PROMO.href} target="_blank" rel="noopener noreferrer" className={STRIP_CLS}>
            <span aria-hidden className="signal-dot is-live !h-1.5 !w-1.5" />
            <StripText label={CHECKER_PROMO.label} more={CHECKER_PROMO.more} />
            <SwapArrow className="h-3.5 w-3.5 shrink-0" />
          </a>
        ) : (
          <Link href={PROMO.href} className={STRIP_CLS}>
            <NavBadge>{PROMO.badge}</NavBadge>
            <StripText label={PROMO.label} more={PROMO.more} />
            <SwapArrow className="h-3.5 w-3.5 shrink-0" />
          </Link>
        )}

        {/* Main bar */}
        <div className={`relative border-b transition-[background-color,border-color,box-shadow] duration-300 ${bar}`}>
          <div className="mx-auto flex h-[4.25rem] w-full max-w-7xl items-center justify-between gap-6 px-6 sm:px-8 lg:px-10">
            <div className="flex h-full min-w-0 items-center gap-8">
              <Wordmark />

              <nav
                className="relative hidden h-full items-center xl:flex"
                aria-label="Primary"
                onMouseLeave={() => {
                  setHover(null);
                  showLater(null, 200);
                }}
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 h-9 -translate-y-1/2 bg-cream/[0.055]"
                  style={{
                    left: ind.x,
                    width: ind.w,
                    opacity: ind.on ? 1 : 0,
                    transition: ind.snap
                      ? "opacity 200ms ease"
                      : `left 380ms ${EASE}, width 380ms ${EASE}, opacity 200ms ease`,
                  }}
                />
                <ul className="flex h-full items-center">
                  {NAV.map((item, i) => (
                    <Fragment key={item.label}>
                      {i === NAV_AUDIENCES ? <li aria-hidden className="mx-2.5 h-4 w-px bg-line-strong" /> : null}
                      <li
                        ref={(el) => {
                          items.current[i] = el;
                        }}
                        className="group/item relative flex h-9 items-center"
                        onMouseEnter={() => {
                          setHover(i);
                          if (item.menu) showLater(item.menu, menuRef.current ? 0 : 90);
                          else if (menuRef.current) showLater(null, 120);
                        }}
                      >
                        <DesktopItem
                          item={item}
                          active={isActive(pathname, item)}
                          open={menu !== null && menu === item.menu}
                          onToggle={() => item.menu && show(menuRef.current === item.menu ? null : item.menu)}
                          onToggleKey={(e) => item.menu && onToggleKey(e, item.menu)}
                          toggleRef={(el) => {
                            if (item.menu) toggles.current[item.menu] = el;
                          }}
                        />
                      </li>
                    </Fragment>
                  ))}
                </ul>
              </nav>
            </div>

            <div ref={actions} className="flex shrink-0 items-center gap-2 whitespace-nowrap sm:gap-3">
              <a
                href={LOGIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group hidden h-10 items-center px-3 text-[0.875rem] font-medium tracking-[-0.01em] text-cream/75 transition-colors hover:text-cream sm:inline-flex"
              >
                <span className="link-draw pb-px">Log in</span>
              </a>
              <a
                href={BOOKING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative inline-flex h-10 items-center gap-2 overflow-hidden bg-cream px-4 text-[0.875rem] font-medium tracking-[-0.01em] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-[background-color,scale] duration-300 hover:bg-accent-deep active:scale-[0.985]"
              >
                Talk to us
                <SwapArrow className="h-3.5 w-3.5" />
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-signal transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
                />
              </a>
              <button
                type="button"
                onClick={() => setMobile((v) => !v)}
                aria-expanded={mobile}
                aria-controls="mobile-nav"
                aria-label={mobile ? "Close menu" : "Open menu"}
                className="relative inline-flex h-10 w-10 items-center justify-center border border-line-strong text-cream transition-colors hover:border-cream xl:hidden"
              >
                <span aria-hidden className="relative block h-3 w-[1.125rem]">
                  <span
                    className={`absolute left-0 h-[1.5px] w-full bg-current transition-all duration-300 ${mobile ? "top-1/2 -translate-y-1/2 rotate-45" : "top-0"}`}
                  />
                  <span
                    className={`absolute left-0 h-[1.5px] w-full bg-current transition-all duration-300 ${mobile ? "top-1/2 -translate-y-1/2 -rotate-45" : "bottom-0"}`}
                  />
                </span>
              </button>
            </div>
          </div>

          {/* Desktop menu panel */}
          <div
            id={PANEL_ID}
            inert={!menu}
            onMouseEnter={() => clearTimeout(timer.current)}
            onMouseLeave={() => showLater(null, 200)}
            onKeyDown={onPanelKey}
            className="absolute inset-x-0 top-full hidden overflow-hidden border-line-dark bg-surface shadow-[0_28px_48px_-28px_rgba(10,10,10,0.28)] xl:block"
            style={{
              height: menu ? height : 0,
              borderBottomWidth: menu ? 1 : 0,
              transition: `height 450ms ${EASE}`,
            }}
          >
            <div
              ref={content}
              className="transition-opacity duration-200"
              style={{ opacity: menu ? 1 : 0, transitionDelay: menu ? "60ms" : "0ms" }}
            >
              {shown ? (
                <div key={shown} className="panel-swap" style={{ "--from": `${dir * 18}px` } as CSSProperties}>
                  <MenuPanel k={shown} label={NAV[order(shown)].label} />
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Mobile and tablet menu */}
        <MobileMenu open={mobile} pathname={pathname} />
      </header>
    </>
  );
}

function DesktopItem({
  item,
  active,
  open,
  onToggle,
  onToggleKey,
  toggleRef,
}: {
  item: NavItem;
  active: boolean;
  open: boolean;
  onToggle: () => void;
  onToggleKey: (e: ReactKeyboardEvent) => void;
  toggleRef: (el: HTMLButtonElement | null) => void;
}) {
  const tone = active || open ? "text-cream" : "text-cream/70 group-hover/item:text-cream";
  const marker = active ? <span aria-hidden className="absolute -bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 bg-signal" /> : null;
  const label = "relative z-10 inline-flex h-9 items-center whitespace-nowrap text-[0.875rem] font-medium tracking-[-0.01em] transition-colors duration-200";

  if (!item.menu) {
    return (
      <Link
        href={item.href}
        className={`${label} gap-1.5 px-3 ${tone}`}
        aria-current={active ? "page" : undefined}
        aria-label={item.short ? item.label : undefined}
      >
        {item.short ?? item.label}
        {item.badge ? <NavBadge>{item.badge}</NavBadge> : null}
        {marker}
      </Link>
    );
  }

  // The label goes to the page; the chevron opens the menu (hover opens it too)
  return (
    <>
      <Link href={item.href} className={`${label} pl-3 pr-1 ${tone}`} aria-current={active ? "page" : undefined}>
        {item.label}
        {marker}
      </Link>
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        aria-label={`${item.label} menu`}
        onClick={onToggle}
        onKeyDown={onToggleKey}
        className={`relative z-10 inline-flex h-9 items-center pl-0.5 pr-2.5 transition-colors duration-200 ${tone}`}
      >
        <ChevronDown aria-hidden className={`h-3.5 w-3.5 transition-transform duration-300 ${open ? "rotate-180" : ""}`} strokeWidth={2.25} />
      </button>
    </>
  );
}

/* ---------- Desktop panels: what this is, the links, and a black card ---------- */

function MenuPanel({ k, label }: { k: MenuKey; label: string }) {
  const m = MENUS[k];
  const middle =
    k === "coverage" ? <CoverageGrid /> : k === "insights" ? <LatestInsights /> : <LinkTiles links={m.links ?? []} />;

  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-12 gap-x-8 px-10 py-9">
      <div className="col-span-4 flex flex-col pr-8">
        <Label>{label}</Label>
        <p className="font-display mt-5 max-w-[20rem] text-balance text-[1.625rem] leading-[1.1] text-cream">{m.title}</p>
        <p className="mt-3 max-w-[21rem] text-pretty text-[0.9375rem] leading-relaxed text-cream-muted">{m.body}</p>
        <Link href={m.overview.href} className="group mt-auto inline-flex w-fit items-center gap-2 pt-7 text-[0.875rem] font-medium text-cream">
          <span className="link-signal">{m.overview.label}</span>
          <SwapArrow className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="col-span-5">{middle}</div>
      <div className="col-span-3">
        <InkCard card={m.card} />
      </div>
    </div>
  );
}

const tileGrid = "grid h-full grid-cols-2 gap-px border border-line-dark bg-line-dark";

function LinkTiles({ links }: { links: MenuLink[] }) {
  return (
    <ul className={tileGrid}>
      {links.map((l, i) => (
        <li key={l.href} className="bg-surface">
          <Link href={l.href} className="group flex h-full flex-col p-5 transition-colors duration-200 hover:bg-ink-2">
            <span className="flex items-center justify-between">
              <span className="font-mono text-[0.6875rem] text-subtle">{pad(i + 1)}</span>
              <SwapArrow className="h-3.5 w-3.5 text-subtle transition-colors duration-200 group-hover:text-cream" />
            </span>
            <span className="mt-6 text-[0.9375rem] font-medium tracking-[-0.012em] text-cream">{l.label}</span>
            <span className="mt-1 text-pretty text-[0.8125rem] leading-snug text-cream-muted">{l.desc}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function CoverageGrid() {
  const starts = EXPOSURE_GROUPS.map((_, gi) => EXPOSURE_GROUPS.slice(0, gi).reduce((n, g) => n + g.items.length, 0));
  return (
    <div className={tileGrid}>
      {EXPOSURE_GROUPS.map((g, gi) => (
        <div key={g.name} className="bg-surface p-5">
          <p className="text-[0.9375rem] font-medium tracking-[-0.012em] text-cream">{g.name}</p>
          <ul className="mt-3 space-y-1.5">
            {g.items.map((x, xi) => (
              <li key={x.short} className="flex items-baseline gap-2.5 text-[0.8125rem] text-cream-muted">
                <span className="font-mono text-[0.6875rem] text-subtle">{pad(starts[gi] + xi + 1)}</span>
                {x.short}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function LatestInsights() {
  return (
    <ul className="flex h-full flex-col divide-y divide-line-dark border border-line-dark bg-surface">
      {INSIGHTS.slice(0, 3).map((p) => (
        <li key={p.slug} className="flex-1">
          <Link href={`/insights/${p.slug}`} className="group flex h-full items-start justify-between gap-6 px-5 py-4 transition-colors duration-200 hover:bg-ink-2">
            <span className="min-w-0">
              <span className="block font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-subtle">
                {p.tag} · {p.minutes} min read
              </span>
              <span className="mt-1.5 block text-[0.9375rem] font-medium tracking-[-0.012em] text-cream">{p.title}</span>
              <span className="mt-0.5 block truncate text-[0.8125rem] text-cream-muted">{p.dek}</span>
            </span>
            <SwapArrow className="mt-0.5 h-3.5 w-3.5 text-subtle transition-colors duration-200 group-hover:text-cream" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The logo's black block as a card. With a link it is one big link; without, it closes with "Talk to us". */
function InkCard({ card }: { card: MenuCard }) {
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-cream p-6 text-ink">
      <div aria-hidden className="grid-texture pointer-events-none absolute inset-0" />
      <p className="eyebrow relative flex items-center gap-3 text-ink/55">
        <span aria-hidden className="signal-dot" />
        {card.label}
      </p>
      <p className="font-display relative mt-5 text-balance text-[1.25rem] leading-[1.15]">{card.title}</p>
      <p className="relative mt-2.5 text-pretty text-[0.8125rem] leading-relaxed text-ink/65">{card.body}</p>
      <div className="relative mt-auto pt-6">
        {card.link ? (
          <Link href={card.link.href} className="group inline-flex items-center gap-2 text-[0.875rem] font-medium after:absolute after:inset-0">
            <span className="link-signal">{card.link.label}</span>
            <SwapArrow className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <a
            href={BOOKING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex h-10 items-center gap-2 bg-ink px-4 text-[0.875rem] font-medium text-cream transition-colors duration-300 hover:bg-ink-3"
          >
            Talk to us
            <SwapArrow className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}

/* ---------- Mobile and tablet ---------- */

function subLinks(k: MenuKey): MenuLink[] {
  if (k === "coverage") {
    return EXPOSURE_GROUPS.map((g) => ({ label: g.name, desc: g.items.map((x) => x.short).join(", "), href: MENUS.coverage.overview.href }));
  }
  if (k === "insights") {
    const guide = MENUS.insights.card;
    return [
      { label: guide.label, desc: guide.body, href: guide.link?.href ?? "/the-problem" },
      ...INSIGHTS.slice(0, 3).map((p) => ({ label: p.title, desc: `${p.tag}, ${p.minutes} min read`, href: `/insights/${p.slug}` })),
    ];
  }
  return MENUS[k].links ?? [];
}

function MobileMenu({ open, pathname }: { open: boolean; pathname: string }) {
  const [expanded, setExpanded] = useState<MenuKey | null>(null);

  useEffect(() => {
    if (!open) setExpanded(null);
  }, [open]);

  return (
    <div
      id="mobile-nav"
      className={`absolute inset-x-0 top-full overflow-y-auto overscroll-contain border-t border-line-dark bg-ink xl:hidden ${open ? "block" : "hidden"}`}
      style={{ height: "calc(100dvh - 6.5rem)" }}
    >
      <nav className="mx-auto flex min-h-full w-full max-w-7xl flex-col px-6 pb-8 pt-2 sm:px-8" aria-label="Mobile">
        <ul>
          {NAV.map((item, i) => {
            const active = isActive(pathname, item);
            const isOpen = item.menu !== undefined && expanded === item.menu;
            return (
              <li
                key={item.label}
                className={`menu-in border-b ${i === NAV_AUDIENCES - 1 ? "border-line-strong" : "border-line-dark"}`}
                style={{ animationDelay: `${60 + i * 45}ms` }}
              >
                <div className="flex items-center gap-3">
                  <Link href={item.href} className="group flex flex-1 items-center gap-4 py-5 text-cream" aria-current={active ? "page" : undefined}>
                    <span className="w-7 shrink-0 font-mono text-[0.6875rem] text-subtle">{pad(i + 1)}</span>
                    <span className="font-display text-[1.625rem] leading-none tracking-[-0.035em] sm:text-[1.875rem]">{item.label}</span>
                    {item.badge ? <NavBadge>{item.badge}</NavBadge> : null}
                    {active ? <span aria-hidden className="h-2 w-2 shrink-0 bg-signal" /> : null}
                  </Link>
                  {item.menu ? (
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`mobile-${item.menu}`}
                      aria-label={`${isOpen ? "Hide" : "Show"} ${item.label} links`}
                      onClick={() => setExpanded(isOpen ? null : (item.menu ?? null))}
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center border transition-colors duration-300 ${
                        isOpen ? "border-cream bg-cream text-ink" : "border-line-strong text-cream"
                      }`}
                    >
                      <Plus aria-hidden className={`h-4 w-4 transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`} />
                    </button>
                  ) : (
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center text-subtle">
                      <SwapArrow className="h-4 w-4" />
                    </span>
                  )}
                </div>
                {item.menu ? (
                  <ul id={`mobile-${item.menu}`} hidden={!isOpen} className="grid gap-x-6 gap-y-1 pb-5 pl-11 sm:grid-cols-2">
                    {subLinks(item.menu).map((l) => (
                      <li key={l.label}>
                        <Link href={l.href} className="block py-2">
                          <span className="block text-[0.9375rem] font-medium tracking-[-0.012em] text-cream">{l.label}</span>
                          <span className="mt-0.5 block text-[0.8125rem] leading-snug text-cream-muted">{l.desc}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
        <div className="menu-in mt-auto grid gap-3 pt-10 sm:grid-cols-2" style={{ animationDelay: `${60 + NAV.length * 45}ms` }}>
          <a
            href={LOGIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-[3.25rem] items-center justify-center border border-line-strong bg-surface text-base font-medium text-cream"
          >
            Log in
          </a>
          <a
            href={BOOKING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex h-[3.25rem] items-center justify-center gap-2.5 bg-cream text-base font-medium text-ink"
          >
            Talk to us
            <SwapArrow />
          </a>
        </div>
      </nav>
    </div>
  );
}

