"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { preload } from "react-dom";
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useIsLoggedIn } from "@/components/providers/masked-contact";
import {
  SLIDES,
  type MobileSlide,
  EnvelopeScene,
  PETALS,
  DEFAULT_SHINE,
  shineMaskStyle,
  shineStars,
} from "@/components/home/mobile-hero-banner";

/**
 * A főoldal desktop bannere (mobilon a MobileHeroBanner fut).
 *
 * Balra a dia szövege a régi, vastag, nagybetűs címstílussal; jobbra egy
 * álló, lekerekített képkártyában pontosan a mobil banner diái futnak a
 * saját animációikkal (videó, kinyíló boríték, REC keret vakuval,
 * csillogó átváltozás, virágszirmok, csillanások, matricák). A kártya a
 * mobil képernyő arányát követi (kb. 390 × 760), így az animációk a képen
 * ugyanott futnak, mint mobilon.
 */

const IMAGE_MS = 5000;
const VIDEO_SAFETY_MS = 9000;
/* A régi dia elsötétülésének hossza (globals.css .mobile-hero-slide-out). */
const FADE_OUT_MS = 700;

/* A képkártya mérete (a mobil képernyő aránya). */
const CARD = {
  md: { w: 262, h: 510 },
  lg: { w: 300, h: 584 },
};

const GOLDS = new Set(["#B8925A", "#9E7A45", "#B5862A"]);

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const DESKTOP_QUERY = "(min-width: 768px)";
const LG_QUERY = "(min-width: 1024px)";
const mediaStore = (q: string) => ({
  subscribe: (cb: () => void) => {
    const mq = window.matchMedia(q);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
  },
  get: () => window.matchMedia(q).matches,
});
const reducedStore = mediaStore(REDUCED_QUERY);
const desktopStore = mediaStore(DESKTOP_QUERY);
const lgStore = mediaStore(LG_QUERY);

/** A dia képi rétegei – a mobil banner animációi, szöveg nélkül. */
function SlideVisual({
  s,
  i,
  on,
  fading,
  animKey,
  reduced,
  cardW,
  videoRef,
  onVideoEnded,
  onVideoMeta,
}: {
  s: MobileSlide;
  i: number;
  on: boolean;
  fading: boolean;
  animKey: number;
  reduced: boolean;
  cardW: number;
  videoRef: (el: HTMLVideoElement | null) => void;
  onVideoEnded: () => void;
  onVideoMeta: (ms: number) => void;
}) {
  const live = on || fading;
  return (
    <div
      aria-hidden={!on || undefined}
      className={`absolute inset-0 ${on ? "mobile-hero-slide-in z-[1] opacity-100" : "mobile-hero-slide-out pointer-events-none opacity-0"}`}
    >
      {s.video ? (
        <video
          ref={videoRef}
          src={s.video}
          poster={s.img}
          muted
          playsInline
          preload="auto"
          data-dslide={i}
          aria-label={s.alt}
          onEnded={onVideoEnded}
          onLoadedMetadata={(e) => onVideoMeta(e.currentTarget.duration * 1000)}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: s.focus }}
        />
      ) : s.img && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          key={`img-${animKey}`}
          src={s.img}
          alt={s.alt}
          decoding="sync"
          className={`absolute inset-0 h-full w-full object-cover ${live ? (s.zoomClass ?? "mobile-hero-zoom") : ""}`}
          style={{ objectPosition: s.focus }}
        />
      )}

      {/* Csillogó átváltozás (fodrász, torta) */}
      {s.before && s.beforeFx !== "petals" && !reduced && live && (
        <span key={`shine-${animKey}`} aria-hidden className="absolute inset-0">
          <span className="mhb-comb-before absolute inset-0 overflow-hidden" style={shineMaskStyle(s.shine ?? DEFAULT_SHINE)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.before} alt="" className={`absolute inset-0 h-full w-full object-cover ${s.zoomClass ?? "mobile-hero-zoom"}`} style={{ objectPosition: s.focus }} />
          </span>
          <svg aria-hidden width="0" height="0" className="absolute">
            <defs>
              <radialGradient id={`dhb-shine-halo-${i}`}>
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                <stop offset="35%" stopColor="#CFE6FF" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#9CCBFF" stopOpacity="0" />
              </radialGradient>
            </defs>
          </svg>
          {shineStars(s.shine ?? DEFAULT_SHINE).map((st, k) => (
            <svg
              key={k}
              viewBox="-12 -12 24 24"
              className="mhb-shine-star absolute"
              style={{ left: `${st.x}%`, top: `${st.y}%`, width: st.size * 1.6, height: st.size * 1.6, animationDelay: `${st.delay}s` }}
            >
              <circle r="12" fill={`url(#dhb-shine-halo-${i})`} />
              <path d="M0 -9 C 0.8 -2 2 -0.8 9 0 C 2 0.8 0.8 2 0 9 C -0.8 2 -2 0.8 -9 0 C -2 -0.8 -0.8 -2 0 -9 Z" fill="#FFFFFF" />
            </svg>
          ))}
        </span>
      )}

      {/* Virágszirmok (virágos dia) */}
      {s.before && s.beforeFx === "petals" && !reduced && live && (
        <span key={`petals-${animKey}`} aria-hidden className="absolute inset-0 overflow-hidden">
          <span className="mhb-petal-before absolute inset-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.before} alt="" className={`absolute inset-0 h-full w-full object-cover ${s.zoomClass ?? "mobile-hero-zoom"}`} style={{ objectPosition: s.focus }} />
          </span>
          {PETALS.map((pt, k) => (
            <span
              key={k}
              className="mhb-petal absolute"
              style={{
                left: `${pt.x}%`,
                top: `${pt.y}%`,
                width: pt.size,
                height: pt.size * 1.25,
                animationDelay: `${pt.delay}s`,
                ["--sx" as string]: `${pt.sx}px`,
                ["--sy" as string]: `${pt.sy}px`,
                ["--r0" as string]: `${pt.r0}deg`,
                ["--r1" as string]: `${pt.r1}deg`,
                ["--fall" as string]: `${pt.fall}px`,
              }}
            >
              <svg viewBox="-10 -12 20 24" className="h-full w-full">
                <path d="M0 -11 C 7 -8 9 2 0 11 C -9 2 -7 -8 0 -11 Z" fill={pt.color} />
                <path d="M0 -9 C 1.5 -3 1.5 3 0 9" stroke="rgba(255,255,255,0.55)" strokeWidth="0.8" fill="none" />
              </svg>
            </span>
          ))}
        </span>
      )}

      {/* Csillanások (sminkes dia) */}
      {s.glow && !reduced && live && (
        <span key={`glow-${animKey}`} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {s.glow.sparkles.map((sp, k) => (
            <svg
              key={k}
              viewBox="-12 -12 24 24"
              className="mhb-glow-sparkle absolute"
              style={{ left: `${sp.x}%`, top: `${sp.y}%`, width: sp.size, height: sp.size, animationDelay: `${sp.delay}s` }}
            >
              <path d="M0 -12 C 1 -3 3 -1 12 0 C 3 1 1 3 0 12 C -1 3 -3 1 -12 0 C -3 -1 -1 -3 0 -12 Z" fill="#FFFDF8" />
            </svg>
          ))}
        </span>
      )}

      {/* Kinyíló arany boríték (meghívós dia) */}
      {s.overlay === "envelope" && (
        <EnvelopeScene label={s.alt} active={on} envW={`${Math.round(cardW * 0.92)}px`} envShift={`${Math.round(cardW / 2)}px`} shade={false} />
      )}

      {/* REC keret vakuval (fotós dia) */}
      {s.overlay === "viewfinder" && (
        <span key={`rec-${animKey}`} aria-hidden className="absolute inset-x-5 bottom-[46%] top-16">
          {live && <span className="mobile-hero-dim absolute inset-0" />}
          {on && <span className="mobile-hero-flash absolute inset-0 bg-white" />}
          {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-b-2 border-r-2"].map((c) => (
            <span key={c} className={`absolute h-7 w-7 border-white/80 ${c}`} />
          ))}
          <span className="absolute left-3 top-3 flex items-center gap-1.5 text-[11px] font-bold tracking-[0.2em] text-white/90">
            <span className="mobile-hero-rec h-2 w-2 rounded-full bg-[#FF4D4D]" />
            REC
          </span>
        </span>
      )}

      {/* Matrica */}
      {s.sticker && (
        <span
          key={`sticker-${s.before && s.beforeFx === "petals" ? animKey : 0}`}
          aria-hidden
          className={`absolute grid aspect-square w-24 rotate-[-10deg] ${s.before && s.beforeFx === "petals" && !reduced ? "mhb-sticker-pop" : ""} place-items-center whitespace-pre-line rounded-full text-center font-['Great_Vibes'] text-[1.5rem] leading-[0.95] shadow-[0_10px_24px_-8px_rgba(0,0,0,0.45)] ring-2 ring-white ${
            s.key === "torta" ? "left-4 top-[16%] bg-[#F3E8D6] text-[#9E7A45]" : "right-4 top-[14%] bg-white/90 text-[#B8925A]"
          }`}
        >
          {s.sticker}
        </span>
      )}
    </div>
  );
}

export function HeroCarousel() {
  /* Csak desktopon töltjük előre a diák képeit. */
  SLIDES.forEach((s, i) => s.img && preload(s.img, { as: "image", fetchPriority: i === 0 ? "high" : "low", media: DESKTOP_QUERY }));
  SLIDES.forEach((s) => s.before && preload(s.before, { as: "image", fetchPriority: "low", media: DESKTOP_QUERY }));

  const isDesktop = useSyncExternalStore(desktopStore.subscribe, desktopStore.get, () => false);
  const isLg = useSyncExternalStore(lgStore.subscribe, lgStore.get, () => true);
  const reduced = useSyncExternalStore(reducedStore.subscribe, reducedStore.get, () => false);
  const card = isLg ? CARD.lg : CARD.md;

  const [index, setIndex] = useState(0);
  /* Az épp elhalványuló dia megtartja az animációit a sötétülés végéig;
     minden váltásnál nő az aktiválási számláló (az animációk kulcsa). */
  const [shownIndex, setShownIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [activation, setActivation] = useState(0);
  if (shownIndex !== index) {
    setPrevIndex(shownIndex);
    setShownIndex(index);
    setActivation((n) => n + 1);
  }

  const [override, setOverride] = useState<boolean | null>(null);
  const paused = override ?? reduced;
  const loggedIn = useIsLoggedIn();

  /* Videós dia: az elejéről indul, amikor látszik; a végén lapoz. */
  const videoEl = useRef<HTMLVideoElement | null>(null);
  const [videoMs, setVideoMs] = useState(VIDEO_SAFETY_MS);
  const active = SLIDES[index];
  const isVideo = !!active.video && !reduced;
  useEffect(() => {
    const v = videoEl.current;
    if (!v) return;
    v.muted = true;
    v.loop = paused;
    const videoIdx = SLIDES.findIndex((s) => s.video);
    if (index === videoIdx && !reduced) {
      v.currentTime = 0;
      v.play().catch(() => {});
      return;
    }
    const t = setTimeout(() => v.pause(), FADE_OUT_MS + 100);
    return () => clearTimeout(t);
  }, [index, reduced, paused, isDesktop]);

  /* Lapozás: képes diánál IMAGE_MS után, videósnál a videó végén (tartalék
     időzítővel). */
  const slideMs = isVideo ? Math.min(videoMs, VIDEO_SAFETY_MS) : IMAGE_MS;
  useEffect(() => {
    if (paused || !isDesktop) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % SLIDES.length), isVideo ? VIDEO_SAFETY_MS : IMAGE_MS);
    return () => clearTimeout(t);
  }, [paused, isDesktop, index, isVideo]);
  const onVideoEnded = () => {
    if (!paused && SLIDES[index].video) setIndex((i) => (i + 1) % SLIDES.length);
  };

  const go = (dir: number) => setIndex((i) => (i + dir + SLIDES.length) % SLIDES.length);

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

  /* A gomb a kategóriára szűri a listát és odagördít; kategória nélkül a
     kategóriaválasztóhoz gördít. */
  const onCta = (e: React.MouseEvent<HTMLAnchorElement>, s: MobileSlide) => {
    if (s.href) return;
    e.preventDefault();
    window.dispatchEvent(new CustomEvent("eskuvo:set-category", { detail: s.category ?? "" }));
    const target = document.querySelector(s.category ? "#szolgaltatok" : "#kategoriak");
    target?.scrollIntoView({ behavior: window.matchMedia(REDUCED_QUERY).matches ? "auto" : "smooth", block: "start" });
  };

  const accentOf = (s: MobileSlide) => s.colorHover;
  const isGold = (s: MobileSlide) => GOLDS.has(s.colorHover);
  const tint = (s: MobileSlide) =>
    isGold(s)
      ? "radial-gradient(60% 90% at 78% 45%, rgba(201,164,106,0.28) 0%, rgba(201,164,106,0) 70%), radial-gradient(45% 60% at 0% 100%, rgba(201,164,106,0.14) 0%, rgba(201,164,106,0) 70%)"
      : "radial-gradient(60% 90% at 78% 45%, rgba(132,170,166,0.30) 0%, rgba(132,170,166,0) 70%), radial-gradient(45% 60% at 0% 100%, rgba(132,170,166,0.14) 0%, rgba(132,170,166,0) 70%)";

  return (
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
          style={{ background: tint(s), opacity: s.key === active.key ? 1 : 0 }}
        />
      ))}

      <div className="relative mx-auto grid max-w-6xl grid-cols-2 items-center gap-8 px-6 py-10 lg:gap-12 lg:px-8 lg:py-12">
        {/* ── Szöveg: minden dia ugyanabban a cellában, csak az aktív látszik ── */}
        <div className="grid self-stretch pb-14">
          {SLIDES.map((s) => {
            const on = s.key === active.key;
            return (
              <div
                key={s.key}
                aria-hidden={!on || undefined}
                inert={!on || undefined}
                className={`[grid-area:1/1] flex flex-col justify-center ${on ? "mobile-hero-text z-[1]" : "pointer-events-none opacity-0"}`}
              >
                <p className="text-[13px] font-bold uppercase tracking-[0.22em]" style={{ color: accentOf(s) }}>
                  {s.eyebrow}
                </p>
                <h1
                  className="mt-3 font-heading text-[3.4rem] leading-[0.98] tracking-tight text-[#4A5556] lg:text-[4.6rem]"
                  style={{ fontWeight: 950 }}
                >
                  {s.lead}
                  <br />
                  <span style={{ color: accentOf(s) }}>{s.accent}</span>
                </h1>
                <p className="mt-5 max-w-[30rem] text-[17px] leading-relaxed text-gray-700 lg:text-[18px]">{s.blurb}</p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link
                    href={s.href ?? (s.category ? "#szolgaltatok" : "#kategoriak")}
                    onClick={(e) => onCta(e, s)}
                    className={`${isGold(s) ? "tile-cta-gold" : "tile-cta"} inline-flex h-12 items-center gap-2 rounded-full px-7 text-[15px] font-bold`}
                  >
                    {s.cta}
                    {s.href ? <ArrowRight className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
                  </Link>
                  {s.key === "eskuvo" && loggedIn === false && (
                    <Link
                      href="/auth/register"
                      className="inline-flex h-12 items-center rounded-full border border-gray-300/80 bg-white/70 px-7 text-[15px] font-bold text-gray-800 backdrop-blur-sm transition-colors hover:bg-white"
                    >
                      Regisztráció
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Képkártya a mobil diák animációival (a jobb oldali fél közepén) ── */}
        <div className="flex justify-center">
        <div className="relative" style={{ width: card.w, height: card.h }}>
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-10 rounded-full blur-3xl transform-gpu transition-colors duration-1000"
            style={{ background: isGold(active) ? "rgba(201,164,106,0.35)" : "rgba(132,170,166,0.35)" }}
          />
          {/* Mögötte két döntött lap – mélységet ad a kártyának */}
          {/* Az alsó élükről legyezőszerűen nyílnak szét, így felül tárulnak ki jobban. */}
          <span aria-hidden className="absolute inset-0 origin-bottom translate-x-4 rotate-[10deg] rounded-[34px] bg-white/60 ring-1 ring-black/5 shadow-[0_30px_50px_-30px_rgba(30,40,38,0.4)]" />
          <span aria-hidden className="absolute inset-0 origin-bottom -translate-x-3 -rotate-[8deg] rounded-[34px] bg-white/40 ring-1 ring-black/5" />

          <div className="absolute inset-0 overflow-hidden rounded-[34px] bg-black ring-1 ring-black/10 shadow-[0_40px_70px_-30px_rgba(30,40,38,0.65)]">
            {isDesktop &&
              SLIDES.map((s, i) => (
                <SlideVisual
                  key={s.key}
                  s={s}
                  i={i}
                  on={i === index}
                  fading={i === prevIndex}
                  animKey={i === index ? activation : activation - 1}
                  reduced={reduced}
                  cardW={card.w}
                  videoRef={(el) => { if (s.video) videoEl.current = el; }}
                  onVideoEnded={onVideoEnded}
                  onVideoMeta={(ms) => setVideoMs(ms)}
                />
              ))}
          </div>
        </div>
        </div>

        {/* ── Vezérlés: számláló, idővonal-csíkok, lapozás, szünet ── */}
        <div className="absolute bottom-8 left-6 z-10 flex w-[min(560px,calc(100%-3rem))] items-center gap-5 lg:left-8">
          <p className="shrink-0 font-heading text-gray-800">
            <span className="text-[26px] font-bold leading-none">{String(index + 1).padStart(2, "0")}</span>
            <span className="ml-1 text-[14px] text-gray-400">/ {String(SLIDES.length).padStart(2, "0")}</span>
          </p>
          <div className="flex flex-1 items-center gap-1.5" aria-hidden>
            {SLIDES.map((s, i) => (
              <button
                key={s.key}
                type="button"
                tabIndex={-1}
                onClick={() => setIndex(i)}
                className="h-5 flex-1 cursor-pointer py-2"
                aria-label={`${i + 1}. dia`}
              >
                <span className="block h-[2px] w-full overflow-hidden rounded-full bg-gray-900/10">
                  <span
                    key={i === index ? `run-${activation}-${paused}` : "still"}
                    className={`block h-full rounded-full ${i < index ? "w-full" : i === index ? (paused ? "w-full" : "slide-progress") : "w-0"}`}
                    style={{
                      backgroundColor: accentOf(active),
                      ...(i === index && !paused ? { animationDuration: `${slideMs}ms` } : {}),
                    }}
                  />
                </span>
              </button>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {[
              { label: paused ? "Vetítés indítása" : "Vetítés megállítása", onClick: () => setOverride(!paused), icon: paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" /> },
              { label: "Előző dia", onClick: () => go(-1), icon: <ChevronLeft className="h-4 w-4" /> },
              { label: "Következő dia", onClick: () => go(1), icon: <ChevronRight className="h-4 w-4" /> },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={b.onClick}
                aria-label={b.label}
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-gray-900/10 bg-white/70 text-gray-700 backdrop-blur-sm transition-colors hover:bg-white"
              >
                {b.icon}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
