"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { MapPin, Star, MessageCircle, ArrowRight, Flame, Eye, ChevronDown, ChevronLeft, ChevronRight, Send, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { optimizedImageUrl } from "@/lib/image-utils";
import { CATEGORY_LABELS, type Provider } from "@/lib/types";
import { FavoriteButton } from "@/components/providers/favorite-button";
import { ChatLink, LoginGateLink } from "@/components/providers/masked-contact";
import { quoteHrefFor } from "@/lib/quote-href";

/* ── Szolgáltatói kártya (új dizájn) ─────────────────────────────────────
   Nagy, ujjal lapozható fotó, rajta üveg címkék és a név / hely /
   értékelés, jobbra lent a Megnézem gomb. A rövid bemutatkozás rejtve
   van: a „Bemutatkozás” gombra a kép alatt fehér panelen nyílik le. */

/* Ennyi ideig látszik egy kép a kártya slideshow-jában. */
const SLIDE_MS = 4000;

/* A képernyő fölött és alatt ennyire lévő kártyák képei vannak betöltve. */
const NEAR_MARGIN = "600px 0px";

/* Igaz, amíg a kártya a képernyő közelében van. A hosszú listákban csak ezek
   a kártyák tartanak képsávot és üveghatást: az iPhone Safari minden
   lapozható sávot és a fölötte lévő elemeket külön rétegként tart a
   memóriában, és sok kártyánál összeomlik. */
function useNearScreen(ref: RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => setNear(entries[entries.length - 1].isIntersecting), { rootMargin: NEAR_MARGIN });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return near;
}

/* A slideshow-ból csak az aktuális és a szomszédos képek kellenek (az utolsó
   után az első jön). */
const nearSlide = (i: number, idx: number, count: number) =>
  Math.abs(i - idx) <= 1 || i === (idx + 1) % count;

/* Kicsinyített kép; ha a kicsinyítés nem sikerül, az eredetit mutatja. */
function CardImage({ src, alt, width }: { src: string; alt: string; width: number }) {
  const [failed, setFailed] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={failed ? src : optimizedImageUrl(src, width)}
      alt={alt}
      decoding="async"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}

/* ── Közös slideshow: automatikus lapozás, amíg a fotó legalább félig a
   képernyőn van és a látogató nem fogja; kézi húzással is lapozható. */
export function useSlideshow(count: number) {
  const [idx, setIdx] = useState(0);
  const stripRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [holding, setHolding] = useState(false);
  /* A távoli kártya képsávja kikerül az oldalból; visszatérve ott folytatja,
     ahol abbahagyta. */
  const idxRef = useRef(0);
  const attachStrip = useCallback((el: HTMLDivElement | null) => {
    stripRef.current = el;
    if (el) el.scrollLeft = idxRef.current * el.clientWidth;
  }, []);
  const playing = visible && !holding && count > 1;

  const onScroll = () => {
    const el = stripRef.current;
    if (!el) return;
    idxRef.current = Math.round(el.scrollLeft / el.clientWidth);
    setIdx(idxRef.current);
  };

  useEffect(() => {
    const el = cardRef.current;
    if (!el || count < 2) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && e.intersectionRatio > 0.5), { threshold: [0, 0.5, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, [count]);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      const el = stripRef.current;
      if (!el) return;
      const next = (idx + 1) % count;
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollTo({ left: next * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
    }, SLIDE_MS);
    return () => clearTimeout(t);
  }, [playing, idx, count]);

  const holdHandlers = {
    onPointerDown: () => setHolding(true),
    onPointerUp: () => setHolding(false),
    onPointerCancel: () => setHolding(false),
    onPointerLeave: () => setHolding(false),
  };

  return { stripRef, attachStrip, cardRef, idx, onScroll, playing, holdHandlers };
}

/* A slideshow kis, töltődő státuszcsíkjai. */
export function SlideBars({ count, idx, playing, className }: { count: number; idx: number; playing: boolean; className?: string }) {
  if (count < 2) return null;
  return (
    <div className={cn("flex justify-center gap-1", className)} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="h-[3px] w-4 overflow-hidden rounded-full bg-white/35">
          <span
            key={i === idx ? `run-${idx}` : "still"}
            className={cn("block h-full rounded-full bg-white", i < idx ? "w-full" : i === idx ? "slide-progress" : "w-0")}
            style={i === idx ? { animationDuration: `${SLIDE_MS}ms`, animationPlayState: playing ? "running" : "paused" } : undefined}
          />
        </span>
      ))}
    </div>
  );
}

export const FEATURED_COLOR: Record<string, string> = {
  gold: "fill-[#B8925A] text-[#B8925A]",
  silver: "fill-slate-500 text-slate-500",
  teal: "fill-[#84AAA6] text-[#84AAA6]",
};

export const FEATURED_LABEL: Record<string, string> = {
  gold: "Arany partner",
  silver: "Ezüst partner",
  teal: "Kiemelt",
};

export function ProviderTile({
  provider,
  isOwner = false,
  initialLiked = false,
  onUnlike,
  backTo,
  disableLink = false,
}: {
  provider: Provider;
  isOwner?: boolean;
  initialLiked?: boolean;
  onUnlike?: (id: string) => void;
  backTo?: string;
  /** Előnézet (pl. a saját profil): a kártya nem visz a részletes oldalra. */
  disableLink?: boolean;
}) {
  const anchorId = backTo ? `provider-${provider.id}` : undefined;
  const backHref = backTo ? `${backTo.replace(/#.*$/, "")}#${anchorId}` : undefined;
  const detailHref = disableLink
    ? undefined
    : backHref
    ? `/providers/${provider.id}?from=${encodeURIComponent(backHref)}`
    : `/providers/${provider.id}`;

  const images = [...(provider.gallery_urls ?? [])];
  if (images.length === 0 && provider.avatar_url) images.push(provider.avatar_url);
  const shown = images.slice(0, 6);

  const [open, setOpen] = useState(false);
  const [viewerAt, setViewerAt] = useState<number | null>(null);
  const { attachStrip, cardRef, idx, onScroll, playing, holdHandlers } = useSlideshow(shown.length);
  const near = useNearScreen(cardRef);

  const rating = provider.average_rating ?? 0;
  const reviews = provider.review_count ?? 0;
  const counties = provider.counties ?? [];
  const cats = provider.categories ?? [];
  const intro = provider.description?.trim();

  return (
    <article id={anchorId} className="group scroll-mt-24 flex flex-col">
      {/* Fotó + ráírt adatok */}
      <div
        ref={cardRef}
        {...holdHandlers}
        className={cn("relative z-10 overflow-hidden rounded-[30px] bg-[#EEF3F2] aspect-[4/4.4] sm:aspect-[4/4] ring-1 ring-white/70 shadow-[0_30px_50px_-28px_rgba(20,45,42,0.6)]", !near && "glass-off")}>
        {shown.length > 0 ? near && (
          <div ref={attachStrip} onScroll={onScroll} className="flex h-full w-full snap-x snap-mandatory overflow-x-auto scrollbar-none">
            {shown.map((src, i) => (
              <button
                key={src + i}
                type="button"
                onClick={() => setViewerAt(i)}
                aria-label="Képek megtekintése"
                className="relative h-full w-full shrink-0 snap-center cursor-zoom-in"
              >
                {nearSlide(i, idx, shown.length) && <CardImage src={src} alt={i === 0 ? provider.full_name : ""} width={828} />}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center font-heading text-6xl font-bold text-[#84AAA6]/40">
            {provider.full_name.charAt(0)}
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f1a19]/90 via-[#0f1a19]/15 to-black/10" />

        {/* Felső sor: címke, galéria-pöttyök, kedvenc */}
        <div className="pointer-events-none absolute inset-x-3.5 top-3.5 flex items-start justify-between gap-2">
          {/* Kiemelt címke (ha van) és mellette mindig a megtekintések száma */}
          <div className="flex items-center gap-1.5">
            {provider.featured && (
              <span className="glass-strong inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-[#262626]">
                <Flame className={cn("h-4 w-4", FEATURED_COLOR[provider.featured])} />
                {FEATURED_LABEL[provider.featured] ?? "Kiemelt"}
              </span>
            )}
            <span className="glass-dark inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-semibold text-white" title="Megtekintések">
              <Eye className="h-3.5 w-3.5" /> {provider.view_count ?? 0}
            </span>
          </div>
          {!isOwner && (
            <div className="pointer-events-auto glass-strong rounded-full">
              <FavoriteButton providerId={provider.id} initialLiked={initialLiked} onUnlike={onUnlike} iconOnly />
            </div>
          )}
        </div>

        {/* Alsó sáv: név, hely, értékelés, gombok */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 text-white">
          <SlideBars count={shown.length} idx={idx} playing={playing} className="mb-3" />
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/20 ring-2 ring-white/90 shadow-[0_8px_20px_-8px_rgba(0,0,0,0.6)]">
              {provider.avatar_url ? (
                near && <CardImage src={provider.avatar_url} alt="" width={256} />
              ) : (
                <span className="font-heading text-xl font-bold">{provider.full_name.charAt(0)}</span>
              )}
            </span>
            <div className="min-w-0">
              {cats.length > 0 && (
                <p className="truncate text-[11px] uppercase tracking-[0.14em] text-white/75">
                  {cats.slice(0, 2).map((c) => CATEGORY_LABELS[c] ?? c).join(" · ")}
                </p>
              )}
              <h3 className="mt-0.5 font-heading text-[21px] font-bold leading-tight line-clamp-2">{provider.full_name}</h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-white/90">
                {counties.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" />{counties[0]}{counties.length > 1 && ` +${counties.length - 1}`}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Star className="h-4 w-4 fill-white" />
                  {rating > 0 ? rating.toFixed(1) : "Új"}{reviews > 0 && ` (${reviews})`}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              className="pointer-events-auto glass-dark inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold"
            >
              Bemutatkozás
              <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
            </button>
            {detailHref && (
              <a href={detailHref} className="pointer-events-auto glass-dark flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-4 pr-1.5 text-[14px] font-semibold">
                Megnézem
                <span className="tile-cta flex h-8 w-8 items-center justify-center rounded-full">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Lenyíló fehér bemutatkozó panel – a kép alá csúszik */}
      <div className={cn("grid transition-[grid-template-rows] duration-300 ease-out", open ? "-mt-8 grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="-mx-2 overflow-hidden">
          <div className="px-2 pb-3">
            <div className={cn("rounded-b-[30px] bg-white/85 px-5 pb-5 pt-12 ring-1 ring-black/[0.06] shadow-[0_8px_18px_-12px_rgba(20,45,42,0.35)] transition-opacity duration-300", open ? "opacity-100" : "opacity-0")}>
              {intro ? (
                <p className="text-[15px] leading-relaxed text-[#404040] whitespace-pre-line">{intro}</p>
              ) : (
                <p className="text-[15px] italic text-[#9ca3af]">Nincs még bemutatkozó szöveg.</p>
              )}
              {!isOwner && (
                <div className="mt-4 flex items-center gap-2">
                  <ChatLink
                    href={`/profil?tab=chat&with=${provider.user_id}`}
                    className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full btn-chat text-[14px] font-semibold"
                  >
                    <MessageCircle className="h-4 w-4" /> Chat
                  </ChatLink>
                  <LoginGateLink
                    href={quoteHrefFor(provider)}
                    message="Az ajánlatkérés csak regisztrált felhasználók számára érhető el."
                    className="tile-cta flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full text-[14px] font-semibold"
                  >
                    <Send className="h-4 w-4" /> Ajánlatkérés
                  </LoginGateLink>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {viewerAt !== null && (
        <GalleryViewer
          provider={provider}
          images={images}
          startAt={viewerAt}
          detailHref={detailHref}
          onClose={() => setViewerAt(null)}
        />
      )}
    </article>
  );
}

/* ── Listanézet sora („magazin” kártya) ──────────────────────────────────
   Bal oldalt a kártya széléig kifutó, magától lapozó fotó, jobbra
   kategória, név és a bemutatkozás eleje, alul megye, értékelés és a
   Megnézem gomb. A „Bővebben” a teljes bemutatkozást, a chatet és az
   ajánlatkérést nyitja le. Az arany partner dupla arany keretet és arany
   gombot kap. */
const GOLD_CHAT = "bg-[#FBF6EA] text-[#8F6A2A] ring-1 ring-inset ring-[#C9A96A]/55 hover:bg-[#F5ECD8]";
const GOLD_CTA = "bg-[linear-gradient(135deg,#CDAE72,#B8925A_60%,#9C7840)] text-white hover:brightness-105";

export function ProviderRow({
  provider,
  isOwner = false,
  backTo,
  disableLink = false,
}: {
  provider: Provider;
  isOwner?: boolean;
  backTo?: string;
  /** Előnézet (pl. a saját profil): a gomb látszik, de nem visz sehova. */
  disableLink?: boolean;
}) {
  const gold = provider.featured === "gold";
  const anchorId = backTo ? `provider-${provider.id}` : undefined;
  const backHref = backTo ? `${backTo.replace(/#.*$/, "")}#${anchorId}` : undefined;
  const detailHref = disableLink
    ? undefined
    : backHref
    ? `/providers/${provider.id}?from=${encodeURIComponent(backHref)}`
    : `/providers/${provider.id}`;
  const [open, setOpen] = useState(false);
  const [viewerAt, setViewerAt] = useState<number | null>(null);

  const rowImages = provider.gallery_urls?.length ? provider.gallery_urls : provider.avatar_url ? [provider.avatar_url] : [];
  /* A sor képe is magától lapoz (mint a kártyán), töltődő csíkokkal. */
  const rowShown = rowImages.slice(0, 6);
  const { attachStrip, cardRef, idx, onScroll, playing, holdHandlers } = useSlideshow(rowShown.length);
  const near = useNearScreen(cardRef);
  const rating = provider.average_rating ?? 0;
  const reviews = provider.review_count ?? 0;
  const counties = provider.counties ?? [];
  const cats = provider.categories ?? [];
  const intro = provider.description?.trim();
  const ctaClass = cn(
    "inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-full text-[13.5px] font-semibold lg:h-9 lg:w-auto lg:pl-4 lg:pr-3",
    gold ? GOLD_CTA : "tile-cta"
  );
  const ctaContent = (
    <>
      <span className="hidden lg:inline">Megnézem</span>
      <ArrowRight className="h-4 w-4" />
    </>
  );

  return (
    <article
      id={anchorId}
      className={cn(
        "relative scroll-mt-24 overflow-hidden rounded-[22px] bg-white lg:rounded-[24px]",
        gold
          ? "ring-[1.5px] ring-[#C9A96A] shadow-[0_24px_46px_-26px_rgba(140,100,20,0.55)]"
          : "ring-1 ring-[#E7EDEC] shadow-[0_20px_44px_-26px_rgba(20,45,42,0.45)]"
      )}
    >
      <div className="flex min-h-[196px] lg:min-h-[232px]">
        {/* A kép a kártya széléig kifut, és magától lapoz. */}
        <div
          ref={cardRef}
          {...holdHandlers}
          className={cn("relative w-[37%] shrink-0 overflow-hidden bg-[#EEF3F2] lg:w-[42%]", !near && "glass-off")}
        >
          {rowShown.length > 0 ? near && (
            <div ref={attachStrip} onScroll={onScroll} className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto scrollbar-none">
              {rowShown.map((src, i) => (
                <button
                  key={src + i}
                  type="button"
                  onClick={() => setViewerAt(i)}
                  aria-label="Képek megtekintése"
                  className="h-full w-full shrink-0 snap-center cursor-zoom-in"
                >
                  {nearSlide(i, idx, rowShown.length) && <CardImage src={src} alt={i === 0 ? provider.full_name : ""} width={640} />}
                </button>
              ))}
            </div>
          ) : (
            <span className="absolute inset-0 flex items-center justify-center font-heading text-5xl font-bold text-[#84AAA6]/50">
              {provider.full_name.charAt(0)}
            </span>
          )}
          {provider.featured && (
            <span
              className={cn(
                "pointer-events-none absolute inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-white/95 px-2 py-1 text-[11px] font-semibold leading-none lg:px-2.5 lg:py-1.5 lg:text-[12.5px]",
                gold ? "left-3 top-3 text-[#6E5220] lg:left-4 lg:top-4" : "left-2 top-2 text-[#262626] lg:left-3 lg:top-3"
              )}
            >
              <Flame className={cn("h-3.5 w-3.5", FEATURED_COLOR[provider.featured])} />
              {FEATURED_LABEL[provider.featured]}
            </span>
          )}
          {rowShown.length > 1 && (
            <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/45 to-transparent pb-2.5 pt-6">
              <SlideBars count={rowShown.length} idx={idx} playing={playing} className="gap-0.5 [&>span]:w-3 lg:gap-1 lg:[&>span]:w-5" />
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col pb-3 pl-4 pr-3.5 pt-4 lg:pb-4 lg:pl-7 lg:pr-5 lg:pt-6">
          {cats.length > 0 && (
            <p className={cn("truncate text-[10px] font-semibold uppercase tracking-[0.1em] lg:text-[11px] lg:tracking-[0.16em]", gold ? "text-[#8F6A2A]" : "text-[#5C8480]", !isOwner && "pr-9")}>
              {cats.slice(0, 2).map((c) => CATEGORY_LABELS[c] ?? c).join(" · ")}
            </p>
          )}
          <h3 className={cn("mt-1 font-heading text-[19px] font-bold leading-[1.2] text-[#262626] line-clamp-2 lg:mt-1.5 lg:text-[25px] lg:line-clamp-1", !isOwner && "pr-7 lg:pr-4")}>
            {provider.full_name}
          </h3>
          {intro && (
            <p className="mt-1.5 text-[13.5px] leading-[1.45] text-[#5b6664] line-clamp-2 lg:mt-2 lg:text-[14.5px]">{intro}</p>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className={cn("mt-1 inline-flex w-fit cursor-pointer items-center gap-1 py-1 text-[13px] font-semibold", gold ? "text-[#8F6A2A]" : "text-[#5C8480]")}
          >
            {open ? "Kevesebb" : "Bővebben"}
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
          </button>

          <div className={cn("mt-auto flex items-center justify-between gap-2 border-t pt-2.5 lg:pt-3.5", gold ? "border-[#E9DDC3]" : "border-[#E1E9E8]")}>
            <div className="flex min-w-0 items-center gap-2 text-[12.5px] text-[#5f6b69] lg:gap-3 lg:text-[14px]">
              {counties.length > 0 && (
                <span className="inline-flex min-w-0 items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{counties[0]}</span>
                  {counties.length > 1 && <span className="shrink-0">+{counties.length - 1}</span>}
                </span>
              )}
              <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#262626]">
                <Star className="h-3.5 w-3.5 fill-[#262626]" />
                {rating > 0 ? rating.toFixed(1) : "Új"}
                {reviews > 0 && <span className="font-normal text-[#6b7280]">({reviews})</span>}
              </span>
            </div>
            {/* Mobilon csak a nyíl fér el. */}
            {detailHref ? (
              <a href={detailHref} aria-label={`${provider.full_name} – megnézem`} className={ctaClass}>
                {ctaContent}
              </a>
            ) : (
              <span aria-hidden className={ctaClass}>{ctaContent}</span>
            )}
          </div>
        </div>

        {!isOwner && (
          <div className="absolute right-2.5 top-2.5 rounded-full bg-[#F0F6F5] lg:right-4 lg:top-4">
            <FavoriteButton providerId={provider.id} initialLiked={false} iconOnly />
          </div>
        )}
      </div>

      <div className={cn("grid transition-[grid-template-rows] duration-300 ease-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden">
          <div className="px-4 pb-4 lg:px-6 lg:pb-5">
            <div className={cn("pt-4 transition-opacity duration-300", open ? "opacity-100" : "opacity-0")}>
              {intro ? (
                <p className="text-[14.5px] leading-relaxed text-[#404040] whitespace-pre-line">{intro}</p>
              ) : (
                <p className="text-[14.5px] italic text-[#9ca3af]">Nincs még bemutatkozó szöveg.</p>
              )}
              {!isOwner && (
                <div className="mt-3 flex items-center gap-2">
                  <ChatLink
                    href={`/profil?tab=chat&with=${provider.user_id}`}
                    className={cn("flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold", gold ? GOLD_CHAT : "btn-chat")}
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Chat
                  </ChatLink>
                  <LoginGateLink
                    href={quoteHrefFor(provider)}
                    message="Az ajánlatkérés csak regisztrált felhasználók számára érhető el."
                    className={cn("flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold", gold ? GOLD_CTA : "tile-cta")}
                  >
                    <Send className="h-3.5 w-3.5" /> Ajánlatkérés
                  </LoginGateLink>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {gold && <span aria-hidden className="pointer-events-none absolute inset-1.5 rounded-[17px] border border-[#C9A96A]/55 lg:rounded-[19px]" />}
      {viewerAt !== null && (
        <GalleryViewer
          provider={provider}
          images={rowImages}
          startAt={viewerAt}
          detailHref={detailHref}
          onClose={() => setViewerAt(null)}
        />
      )}
    </article>
  );
}


/* ── Képnézegető ─────────────────────────────────────────────────────────
   A kártya / listasor / profilfotó képére koppintva teljes képernyőn,
   egyesével lapozhatóan mutatja a szolgáltató összes képét: ujjal oldalra
   húzva, a nyilakkal (desktopon gombokkal és billentyűzettel is). A
   megérintett kép látszik elsőként; felül számláló, alul pöttyök. A
   részletes profilra (ha van rá link) csak a Megnézem gomb visz. */
export function GalleryViewer({
  provider,
  images,
  startAt,
  detailHref,
  onClose,
}: {
  provider: Provider;
  images: string[];
  startAt: number;
  detailHref?: string;
  onClose: () => void;
}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(startAt);
  /* A szülő (lapozó slideshow) újrarajzolásai ne indítsák újra a hatást:
     a bezáró függvényt ref-ből olvassuk. */
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  const goTo = (i: number, smooth = true) => {
    const el = stripRef.current;
    if (!el) return;
    const n = Math.max(0, Math.min(images.length - 1, i));
    el.scrollTo({ left: n * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };
  const goRef = useRef(goTo);
  useEffect(() => { goRef.current = goTo; });

  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    /* A megérintett kép legyen elöl (ugrás animáció nélkül). */
    const el = stripRef.current;
    if (el) el.scrollLeft = startAt * el.clientWidth;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      else if (e.key === "ArrowRight") goRef.current(Math.round((stripRef.current?.scrollLeft ?? 0) / (stripRef.current?.clientWidth || 1)) + 1);
      else if (e.key === "ArrowLeft") goRef.current(Math.round((stripRef.current?.scrollLeft ?? 0) / (stripRef.current?.clientWidth || 1)) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [startAt]);

  const onScroll = () => {
    const el = stripRef.current;
    if (!el) return;
    setCurrent(Math.round(el.scrollLeft / el.clientWidth));
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex flex-col bg-[#0b1110]/95 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`${provider.full_name} képei`}>
      <div className="flex items-center gap-3 px-4 pb-3 pt-[max(14px,env(safe-area-inset-top))] text-white">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/15 ring-2 ring-white/80">
          {provider.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={provider.avatar_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="font-heading font-bold">{provider.full_name.charAt(0)}</span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold leading-tight">{provider.full_name}</p>
          <p className="text-[12px] text-white/65">{current + 1} / {images.length}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Bezárás" className="glass-dark flex h-10 w-10 items-center justify-center rounded-full">
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Lapozható képsáv: egyszerre egy kép, ujjal oldalra húzható */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={stripRef}
          onScroll={onScroll}
          className="flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-contain scrollbar-none"
        >
          {images.map((src, i) => (
            <div key={src + i} className="flex h-full w-full shrink-0 snap-center items-center justify-center px-3 pb-32 pt-2 sm:px-20">
              {/* Itt az eredeti méretű képek látszanak, ezért egyszerre csak az
                  aktuális és a két szomszédja van betöltve. */}
              {Math.abs(i - current) <= 1 && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt={`${provider.full_name} – ${i + 1}. kép`} className="max-h-full max-w-full rounded-[22px] object-contain shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)]" />
              )}
            </div>
          ))}
        </div>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => goTo(current - 1)}
              disabled={current === 0}
              aria-label="Előző kép"
              className="glass-dark absolute left-4 top-[calc(50%-4rem)] hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-white transition-opacity disabled:opacity-30 sm:flex"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => goTo(current + 1)}
              disabled={current === images.length - 1}
              aria-label="Következő kép"
              className="glass-dark absolute right-4 top-[calc(50%-4rem)] hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-white transition-opacity disabled:opacity-30 sm:flex"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>

      {/* Alul pöttyök és a Megnézem gomb */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 bg-gradient-to-t from-[#0b1110] to-transparent px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-10">
        {images.length > 1 && (
          <div className="pointer-events-auto flex items-center gap-1.5">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`${i + 1}. kép`}
                className={cn("h-2 rounded-full transition-all", i === current ? "w-6 bg-white" : "w-2 bg-white/40 hover:bg-white/70")}
              />
            ))}
          </div>
        )}
        {detailHref && (
          <a href={detailHref} className="pointer-events-auto tile-cta flex h-12 items-center gap-2 rounded-full pl-6 pr-2 text-[16px] font-semibold">
            Megnézem
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/25">
              <ArrowRight className="h-4 w-4" />
            </span>
          </a>
        )}
      </div>
    </div>,
    document.body
  );
}
