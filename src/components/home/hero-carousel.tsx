"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { preload } from "react-dom";
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles } from "lucide-react";
import { useIsLoggedIn } from "@/components/providers/masked-contact";
import { MiniPhone } from "@/components/providers/meghivo-promo-card";

/**
 * A főoldal desktop bannere (mobilon a MobileHeroBanner fut).
 *
 * „Szerkesztőségi" elrendezés: balra kis felcím, elegáns talpas cím (a
 * második sora dőlt, a dia kiemelő színében), leírás, gombok és egy finom
 * információs sor; jobbra diánként igényes képkompozíció (boltíves fő fotó,
 * átfedő kisebb fotó, üveg infókártya – a meghívós dián a meghívó-ajánlat
 * kártyájának sötét–arany panelje a három telefonnal). Alul „01 / 04"
 * számláló, töltődő idővonal-csíkok és lapozó gombok.
 *
 * Mind a négy dia folyamatosan az oldalon van ugyanabban a rácscellában (így
 * a banner a legmagasabb dia magasságát veszi fel, és váltáskor nem ugrik
 * az oldal); csak az aktív látszik. A képek így nem dekódolódnak újra.
 */

const INTERVAL_MS = 6500;
const SERIF = "'Cormorant Garamond', Georgia, serif";

type Accent = "teal" | "gold";

const ACCENTS: Record<Accent, { text: string; line: string; tint: string; cta: string; glow: string }> = {
  teal: {
    text: "#5C8480",
    line: "#84AAA6",
    tint: "radial-gradient(70% 90% at 85% 40%, rgba(132,170,166,0.28) 0%, rgba(132,170,166,0) 70%), radial-gradient(50% 60% at 0% 100%, rgba(132,170,166,0.14) 0%, rgba(132,170,166,0) 70%)",
    cta: "tile-cta",
    glow: "rgba(132,170,166,0.45)",
  },
  gold: {
    text: "#9E7A45",
    line: "#C9A46A",
    tint: "radial-gradient(70% 90% at 85% 40%, rgba(201,164,106,0.26) 0%, rgba(201,164,106,0) 70%), radial-gradient(50% 60% at 0% 100%, rgba(201,164,106,0.14) 0%, rgba(201,164,106,0) 70%)",
    cta: "tile-cta-gold",
    glow: "rgba(201,164,106,0.5)",
  },
};

type Slide = {
  key: string;
  accent: Accent;
  eyebrow: string;
  title: string;
  titleItalic: string;
  blurb: string;
  cta: { label: string; href: string; category?: string; down?: boolean };
  meta: string;
};

const SLIDES: Slide[] = [
  {
    key: "szolgaltatok",
    accent: "teal",
    eyebrow: "Esküvői szolgáltatók egy helyen",
    title: "Esküvőre",
    titleItalic: "készülsz?",
    blurb: "Fotósok, zenészek, vőfélyek, helyszínek és még sok más – böngéssz, hasonlíts össze, és kérj ajánlatot egyszerre több szolgáltatótól.",
    cta: { label: "Szolgáltatók", href: "#kategoriak", down: true },
    meta: "Fotós · zenekar · vőfély · helyszín · torta · dekor",
  },
  {
    key: "meghivo",
    accent: "gold",
    eyebrow: "Saját szolgáltatás",
    title: "Digitális",
    titleItalic: "meghívók",
    blurb: "A ti nevetekkel és történetetekkel – egyetlen linken, ami a vendégek telefonján bármikor ott van, visszaszámlálóval és online visszajelzéssel.",
    cta: { label: "Megnézem", href: "/meghivo" },
    meta: "BASIC · SILVER · GOLD — már 14 900 Ft-tól",
  },
  {
    key: "fotos",
    accent: "gold",
    eyebrow: "Fotósok, videósok",
    title: "Pillanatok,",
    titleItalic: "örökre",
    blurb: "Az első pillantástól a hajnali táncig – találd meg a fotóst, aki a ti stílusotokban meséli el a nagy napot.",
    cta: { label: "Fotósok", href: "#szolgaltatok", category: "fotosok-videosok" },
    meta: "Kreatív fotó · jegyesfotózás · esküvői film",
  },
  {
    key: "torta",
    accent: "teal",
    eyebrow: "Torták, sütemények",
    title: "Édes",
    titleItalic: "kezdet",
    blurb: "A torta a nagy nap egyik legszebb pillanata – találd meg a cukrászt, aki megálmodja és elkészíti.",
    cta: { label: "Cukrászok", href: "#szolgaltatok", category: "torta-sutemeny" },
    meta: "Emeletes torta · sütibár · macaron",
  },
];

/** Minden kép, ami a banneren megjelenik (előtöltéshez és a rejtett tartóhoz). */
const HERO_IMAGES = [
  "/hero-m/eskuvo.webp",
  "/hero-m/virag.webp",
  "/hero-m/fotos.webp",
  "/meghivo-silver/g6.webp",
  "/meghivo-silver/g3.webp",
  "/hero-m/torta-par.webp",
  "/meghivo/slide-basic.webp",
  "/meghivo/slide-gold.webp",
  "/meghivo/slide-silver.webp",
];

/* ── Képkompozíció építőelemei ─────────────────────────────────────────── */

/** Nagy, boltíves keretű fő fotó. */
function ArchPhoto({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return (
    <div
      className={`overflow-hidden bg-white shadow-[0_40px_70px_-35px_rgba(30,40,38,0.55)] ring-1 ring-black/5 ${className}`}
      /* Boltív: felül félkör (a szélesség fele vízszintesen, a magasság ~35%-a
         függőlegesen), alul enyhe lekerekítés – külön megadva, hogy a böngésző
         ne skálázza le az alsó sarkokat. */
      style={{ borderRadius: "50% 50% 36px 36px / 35% 35% 36px 36px" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} decoding="sync" className="block h-full w-full object-cover" />
    </div>
  );
}

/** Kisebb, átfedő fotó fehér paszpartuval. */
function InsetPhoto({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[26px] border-[6px] border-white bg-white shadow-[0_30px_50px_-25px_rgba(30,40,38,0.6)] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} decoding="sync" className="block h-full w-full object-cover" />
    </div>
  );
}

/** Üveghatású infókártya a fotók szélén. */
function GlassNote({ title, text, accent, className = "" }: { title: string; text: string; accent: Accent; className?: string }) {
  return (
    <div className={`glass-strong rounded-[20px] px-4 py-3 shadow-[0_24px_40px_-24px_rgba(30,40,38,0.55)] ${className}`}>
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: ACCENTS[accent].text }}>
        <Sparkles className="h-3.5 w-3.5" /> {title}
      </p>
      <p className="mt-1 text-[15px] leading-snug text-gray-800">{text}</p>
    </div>
  );
}

function SlideArt({ s }: { s: Slide }) {
  switch (s.key) {
    case "szolgaltatok":
      return (
        <div className="relative mx-auto h-full w-full max-w-[560px]">
          <ArchPhoto src="/hero-m/eskuvo.webp" alt="Menyasszony virágcsokorral" className="absolute right-[6%] top-0 h-[94%] w-[58%]" />
          <InsetPhoto src="/hero-m/virag.webp" alt="Menyasszony csokorral" className="absolute bottom-[4%] left-[6%] h-[46%] w-[34%] -rotate-[4deg]" />
          <GlassNote accent="teal" title="Egy helyen" text="Több száz esküvői szolgáltató" className="absolute left-[2%] top-[14%] w-[44%]" />
        </div>
      );
    case "meghivo":
      return (
        <div className="relative mx-auto h-full w-full max-w-[580px]">
          <div
            className="absolute inset-y-[3%] inset-x-[4%] overflow-hidden rounded-[36px] ring-1 ring-[#B8925A]/45 shadow-[0_40px_70px_-35px_rgba(40,28,10,0.8)]"
            style={{ background: "radial-gradient(120% 80% at 50% 40%, #3A2F20 0%, #1E1912 55%, #120F0B 100%)" }}
          >
            <span aria-hidden className="pointer-events-none absolute left-1/2 top-[42%] h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C9A46A]/25 blur-3xl transform-gpu" />
            <span aria-hidden className="pointer-events-none absolute inset-2.5 rounded-[30px] ring-1 ring-[#C9A46A]/20" />
            <div className="absolute inset-x-0 top-[8%] bottom-[12%] flex items-center justify-center">
              <MiniPhone src="/meghivo/slide-basic.webp" label="Basic" maxH="max-h-[340px]" className="z-0 -mr-8 translate-y-4 -rotate-[10deg]" />
              <MiniPhone src="/meghivo/slide-gold.webp" label="Gold" maxH="max-h-[340px]" className="z-10 -translate-y-1 scale-110" />
              <MiniPhone src="/meghivo/slide-silver.webp" label="Silver" maxH="max-h-[340px]" className="z-0 -ml-8 translate-y-4 rotate-[10deg]" />
            </div>
          </div>
        </div>
      );
    case "fotos":
      return (
        <div className="relative mx-auto h-full w-full max-w-[560px]">
          <ArchPhoto src="/hero-m/fotos.webp" alt="Menyasszony az ablakban" className="absolute left-[10%] top-0 h-[94%] w-[56%]" />
          <InsetPhoto src="/meghivo-silver/g6.webp" alt="Mosolygó menyasszony" className="absolute bottom-[6%] right-[4%] h-[44%] w-[33%] rotate-[4deg]" />
          <GlassNote accent="gold" title="Fotó · videó" text="Ti stílusotokban mesélt nagy nap" className="absolute right-[2%] top-[12%] w-[42%]" />
        </div>
      );
    case "torta":
      return (
        <div className="relative mx-auto h-full w-full max-w-[560px]">
          <ArchPhoto src="/meghivo-silver/g3.webp" alt="Emeletes esküvői torta rózsákkal" className="absolute right-[8%] top-0 h-[94%] w-[56%]" />
          <InsetPhoto src="/hero-m/torta-par.webp" alt="Esküvői torta a párral" className="absolute bottom-[5%] left-[5%] h-[44%] w-[32%] -rotate-[4deg]" />
          <span
            aria-hidden
            className="absolute left-[12%] top-[10%] grid aspect-square w-[22%] -rotate-[10deg] place-items-center rounded-full bg-[#FBF6EE] text-center text-[1.7rem] leading-[0.95] text-[#9E7A45] shadow-[0_18px_30px_-14px_rgba(110,80,40,0.55)] ring-1 ring-[#C9A46A]/50"
            style={{ fontFamily: "'Great Vibes', cursive" }}
          >
            Kóstolj
            <br />
            bele!
          </span>
        </div>
      );
    default:
      return null;
  }
}

/** Figyeli, hogy a látogató kevesebb mozgást kért-e (media query). */
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export function HeroCarousel() {
  /* A banner képei ne várjanak: az első dia magas prioritással, a többi már
     most töltődjön, ne csak a diaváltáskor. */
  preload("/hero-m/eskuvo.webp", { as: "image", fetchPriority: "high", media: "(min-width: 768px)" });
  for (const src of HERO_IMAGES.slice(1)) preload(src, { as: "image", fetchPriority: "low", media: "(min-width: 768px)" });

  const [index, setIndex] = useState(0);
  // Kevesebb mozgás esetén a vetítés alapból áll, de a play gombbal indítható.
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED_QUERY).matches, () => false);
  const [override, setOverride] = useState<boolean | null>(null);
  const paused = override ?? reduced;
  // A Regisztráció gomb csak kijelentkezett látogatónak jelenik meg.
  const loggedIn = useIsLoggedIn();

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % SLIDES.length), INTERVAL_MS);
    return () => clearTimeout(t);
  }, [paused, index]);

  /* Érintőképernyős laptopon legyintéssel is lapozható. */
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = start.x - e.changedTouches[0].clientX;
    const dy = start.y - e.changedTouches[0].clientY;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    go(dx > 0 ? 1 : -1);
  };

  const go = (dir: number) => setIndex((i) => (i + dir + SLIDES.length) % SLIDES.length);

  /* A horgonyra mutató gomb ne ugorjon, hanem gördüljön oda; a kategória-
     gombok előbb a listát szűrik (mint a gyorskategória-csempék). */
  const scrollToAnchor = (e: React.MouseEvent<HTMLAnchorElement>, href: string, category?: string) => {
    if (!href.startsWith("#")) return;
    if (category) window.dispatchEvent(new CustomEvent("eskuvo:set-category", { detail: category }));
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    const reducedMotion = window.matchMedia(REDUCED_QUERY).matches;
    target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  };

  const active = SLIDES[index];

  return (
    /* A háttér a fejléc mögé bújik (negatív felső margó), alul lekerekített. */
    <section
      className="relative z-20 -mt-6 overflow-hidden rounded-b-[32px] border-b border-white bg-[#FAF7F2] pt-6"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      aria-roledescription="carousel"
      aria-label="Főoldali banner"
    >
      {/* Diánként áttűnő, finom színes fény a háttérben */}
      {SLIDES.map((s) => (
        <span
          key={s.key}
          aria-hidden
          className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
          style={{ background: ACCENTS[s.accent].tint, opacity: s.key === active.key ? 1 : 0 }}
        />
      ))}
      {/* Halvány papírszerű fényátmenet felül */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/70 to-transparent" />

      {/* A banner képei végig az oldalon maradnak (rejtve), hogy váltáskor ne
          kelljen újra dekódolni őket. */}
      <div aria-hidden className="pointer-events-none absolute left-0 top-0 h-px w-px overflow-hidden opacity-0">
        {HERO_IMAGES.map((src) => (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img key={src} src={src} alt="" decoding="sync" />
        ))}
      </div>

      <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
        <div className="grid">
          {SLIDES.map((s) => {
            const isActive = s.key === active.key;
            const a = ACCENTS[s.accent];
            return (
              <div
                key={s.key}
                aria-hidden={!isActive || undefined}
                inert={!isActive || undefined}
                className={`[grid-area:1/1] grid min-h-[540px] grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] items-center gap-10 py-12 lg:min-h-[580px] lg:gap-14 ${
                  isActive ? "hero-fade-in z-[1]" : "pointer-events-none opacity-0"
                }`}
              >
                {/* ── Szöveg ── */}
                <div className="max-w-[560px] pb-16">
                  <p className="flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.24em]" style={{ color: a.text }}>
                    <span className="h-px w-10" style={{ backgroundColor: a.line }} />
                    {s.eyebrow}
                  </p>
                  <h1 className="mt-5 text-[64px] leading-[0.98] tracking-[-0.01em] text-[#1F2A28] lg:text-[80px]" style={{ fontFamily: SERIF, fontWeight: 500 }}>
                    {s.title}
                    <span className="block italic" style={{ color: a.text, fontWeight: 400 }}>
                      {s.titleItalic}
                    </span>
                  </h1>
                  <p className="mt-6 max-w-[480px] text-[17px] leading-relaxed text-gray-600 lg:text-[18px]">{s.blurb}</p>

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Link
                      href={s.cta.href}
                      onClick={(e) => scrollToAnchor(e, s.cta.href, s.cta.category)}
                      className={`${a.cta} inline-flex h-12 items-center gap-2 rounded-full px-7 text-[15px] font-semibold`}
                    >
                      {s.cta.label}
                      {s.cta.down ? <ArrowDown className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                    </Link>
                    {s.key === "szolgaltatok" && loggedIn === false && (
                      <Link
                        href="/auth/register"
                        className="inline-flex h-12 items-center rounded-full border border-gray-300/80 bg-white/70 px-7 text-[15px] font-semibold text-gray-800 backdrop-blur-sm transition-colors hover:bg-white"
                      >
                        Regisztráció
                      </Link>
                    )}
                  </div>

                  <div className="mt-9 max-w-[480px] border-t border-black/[0.08] pt-4">
                    <p className="text-[13px] tracking-[0.04em] text-gray-500">{s.meta}</p>
                  </div>
                </div>

                {/* ── Képkompozíció ── */}
                <div className="relative h-[460px] lg:h-[500px]">
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transform-gpu"
                    style={{ background: a.glow, opacity: 0.35 }}
                  />
                  <SlideArt s={s} />
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Vezérlés: számláló, idővonal-csíkok, lapozás, szünet ── */}
        <div className="absolute bottom-8 left-6 right-6 z-10 flex max-w-[560px] items-center gap-5 lg:left-8">
          <p className="shrink-0 text-gray-800" style={{ fontFamily: SERIF, fontVariantNumeric: "lining-nums" }}>
            <span className="text-[28px] font-medium leading-none">{String(index + 1).padStart(2, "0")}</span>
            <span className="ml-1 text-[15px] text-gray-400">/ {String(SLIDES.length).padStart(2, "0")}</span>
          </p>
          <div className="flex flex-1 items-center gap-1.5" aria-hidden>
            {SLIDES.map((s, i) => (
              <button
                key={s.key}
                type="button"
                tabIndex={-1}
                onClick={() => setIndex(i)}
                className="group h-5 flex-1 cursor-pointer py-2"
                aria-label={`${i + 1}. dia`}
              >
                <span className="block h-[2px] w-full overflow-hidden rounded-full bg-gray-900/10">
                  <span
                    key={i === index ? `run-${index}-${paused}` : "still"}
                    className={`block h-full rounded-full ${i < index ? "w-full" : i === index ? (paused ? "w-full" : "slide-progress") : "w-0"}`}
                    style={{
                      backgroundColor: ACCENTS[active.accent].line,
                      ...(i === index && !paused ? { animationDuration: `${INTERVAL_MS}ms` } : {}),
                    }}
                  />
                </span>
              </button>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOverride(!paused)}
              aria-label={paused ? "Vetítés indítása" : "Vetítés megállítása"}
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-gray-900/10 bg-white/70 text-gray-700 backdrop-blur-sm transition-colors hover:bg-white"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Előző dia"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-gray-900/10 bg-white/70 text-gray-700 backdrop-blur-sm transition-colors hover:bg-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Következő dia"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-gray-900/10 bg-white/70 text-gray-700 backdrop-blur-sm transition-colors hover:bg-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
