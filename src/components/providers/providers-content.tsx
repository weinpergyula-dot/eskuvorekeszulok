"use client";

import { useState, useRef, useEffect, useMemo, useSyncExternalStore } from "react";
import { Search, SearchX, ChevronDown, ChevronLeft, ChevronRight, LayoutGrid, List } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { ProviderRow, ProviderTile } from "./provider-tile";
import { MeghivoPromoCard } from "./meghivo-promo-card";
import type { Provider, ServiceCategory } from "@/lib/types";
import { CATEGORY_LABELS, COUNTIES } from "@/lib/types";
import { displayCount, HOUSE_CATEGORY, HOUSE_OFFER_COUNT, orderedCategories } from "@/lib/categories";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type SortOption = "default" | "rating" | "reviews" | "views";

const tier = (f: Provider["featured"]) => (f === "gold" ? 3 : f === "teal" ? 2 : f === "silver" ? 1 : 0);

// ── Small dropdown ──────────────────────────────────────────────────────────
function FilterSelect({
  value, onChange, options, placeholder, fullWidthMobile = false,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
  fullWidthMobile?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  const selected = options.find((o) => o.value === value);
  return (
    <div ref={ref} className={cn("relative", fullWidthMobile && "w-full sm:w-auto")}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex items-center gap-2 px-3 py-1.5 text-base text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer",
          fullWidthMobile && "w-full justify-between",
        )}
      >
        <span className={cn("truncate", selected ? "text-[#84AAA6]" : "")}>{selected?.label ?? placeholder}</span>
        <ChevronDown className={cn("h-4 w-4 text-gray-400 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className={cn(
          "absolute right-0 top-full mt-1 max-h-72 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-30",
          fullWidthMobile ? "left-0 w-full" : "w-60",
        )}>
          <button
            onClick={() => { onChange(""); setOpen(false); }}
            className={cn("w-full text-left px-4 py-2.5 text-base transition-colors", !value ? "text-[#84AAA6] bg-[#84AAA6]/10 font-medium" : "text-gray-900 hover:bg-[#84AAA6]/10 hover:text-[#84AAA6]")}
          >
            {placeholder}
          </button>
          {options.map((opt) => (
            <button
              key={opt.value}
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={cn("w-full text-left px-4 py-2.5 text-base transition-colors", value === opt.value ? "text-[#84AAA6] bg-[#84AAA6]/10 font-medium" : "text-gray-900 hover:bg-[#84AAA6]/10 hover:text-[#84AAA6]")}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Sort dropdown ───────────────────────────────────────────────────────────
function SortDropdown({ sortBy, setSortBy, fill = false }: { sortBy: SortOption; setSortBy: (s: SortOption) => void; fill?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  const label = sortBy === "default" ? "Alapértelmezett" : sortBy === "rating" ? "Értékelés alapján" : sortBy === "reviews" ? "Értékelések száma alapján" : "Látogatottság alapján";
  return (
    <div ref={ref} className={cn("relative", fill && "min-w-0")}>
      <button onClick={() => setOpen((o) => !o)} className={cn("flex h-full items-center gap-2 px-3 py-1.5 text-base text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer", fill && "w-full justify-between")}>
        <span className={cn(fill && "truncate")}>{label}</span>
        <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-56 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-30">
          {([
            { value: "default", label: "Alapértelmezett" },
            { value: "rating",  label: "Értékelés alapján" },
            { value: "reviews", label: "Értékelések száma alapján" },
            { value: "views",   label: "Látogatottság alapján" },
          ] as { value: SortOption; label: string }[]).map((opt) => (
            <button
              key={opt.value}
              onClick={() => { setSortBy(opt.value); setOpen(false); }}
              className={`w-full text-left px-4 py-2.5 text-base transition-colors ${sortBy === opt.value ? "text-[#84AAA6] bg-[#84AAA6]/10 font-medium" : "text-gray-900 hover:bg-[#84AAA6]/10 hover:text-[#84AAA6]"}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* Desktopon (lg-től) nincs lapozás: a lista görgetésre, 9-esével töltődik. */
const DESKTOP_QUERY = "(min-width: 1024px)";
const BATCH = 9;
const subscribeDesktop = (cb: () => void) => {
  const mq = window.matchMedia(DESKTOP_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

function PageSizeSelect({ pageSize, setPageSize }: { pageSize: number; setPageSize: (n: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} className="flex h-full items-center gap-2 px-3 py-1.5 text-base text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap">
        {pageSize} / oldal
        <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-36 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-30">
          {[10, 50, 100].map((n) => (
            <button
              key={n}
              onClick={() => { setPageSize(n); setOpen(false); }}
              className={`w-full text-left px-4 py-2.5 text-base transition-colors ${pageSize === n ? "text-[#84AAA6] bg-[#84AAA6]/10 font-medium" : "text-gray-900 hover:bg-[#84AAA6]/10 hover:text-[#84AAA6]"}`}
            >
              {n} / oldal
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ViewToggle({ viewMode, setViewMode }: { viewMode: "grid" | "list"; setViewMode: (v: "grid" | "list") => void }) {
  // items-stretch on the parent makes these buttons match the sort button's height.
  return (
    <div className="flex items-stretch rounded-xl border border-gray-200 overflow-hidden">
      <button onClick={() => setViewMode("grid")} className={`px-2.5 flex items-center transition-colors cursor-pointer ${viewMode === "grid" ? "tile-cta text-white" : "bg-white text-gray-500 hover:bg-gray-50"}`} aria-label="Csempés nézet">
        <LayoutGrid className="h-4 w-4" />
      </button>
      <button onClick={() => setViewMode("list")} className={`px-2.5 flex items-center transition-colors cursor-pointer ${viewMode === "list" ? "tile-cta text-white" : "bg-white text-gray-500 hover:bg-gray-50"}`} aria-label="Listás nézet">
        <List className="h-4 w-4" />
      </button>
    </div>
  );
}

/* A kiemeltek utáni lista alapból véletlen sorrendű. A sorrendet egy mag
   (seed) határozza meg, nem a nyers Math.random(): így a profilról a Vissza
   gombbal ugyanaz a sorrend fogadja a látogatót, miközben egy friss
   megnyitás továbbra is új keverést kap. Fisher–Yates, mert a
   `sort(() => Math.random() - 0.5)` nem ad egyenletes eloszlást. */
function seededShuffle<T>(items: T[], seed: number): T[] {
  let state = seed >>> 0 || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ── Providers list ──────────────────────────────────────────────────────────
/** Kisbetűs, ékezet nélküli alak a kereséshez („Fotós” → „fotos”). */
function normalizeSearch(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function ProvidersContent({
  providers,
  categoryCounts,
  hideCategoryPills = false,
}: {
  providers: Provider[];
  categoryCounts: Record<string, number>;
  /** A főoldalon a kategóriaválasztás a gyorskategória-csempékről történik,
      ezért itt sem a desktop pill-sor, sem a mobil legördülő nem jelenik meg –
      a bevezető szöveg is csak a megyeszűrésről szól. */
  hideCategoryPills?: boolean;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [category, setCategory] = useState<string>(searchParams.get("category") ?? "");
  const [county, setCounty] = useState<string>(searchParams.get("county") ?? "");
  /* A főoldalon mobilon a megyeszűrő alapból rejtett; a szekciócím Szűrő
     gombja nyitja ("eskuvo:toggle-filter"). Ha a címből már szűrt megyével
     érkezik a látogató, nyitva indul. */
  const [filterOpen, setFilterOpen] = useState<boolean>(() => !!searchParams.get("county"));
  useEffect(() => {
    const h = () => setFilterOpen((v) => !v);
    window.addEventListener("eskuvo:toggle-filter", h);
    return () => window.removeEventListener("eskuvo:toggle-filter", h);
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("eskuvo:filter-state", { detail: { open: filterOpen, active: !!county } }));
  }, [filterOpen, county]);
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  /* A véletlen sorrend magva. A profil-linkek `sor` paraméterként viszik
     magukkal, így a Vissza gomb ugyanazt a sorrendet hozza vissza. */
  const [orderSeed] = useState(() => {
    const fromUrl = Number(searchParams.get("sor"));
    return Number.isInteger(fromUrl) && fromUrl > 0 ? fromUrl : Math.floor(Math.random() * 1e9) + 1;
  });
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [countyQuery, setCountyQuery] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const isDesktop = useSyncExternalStore(subscribeDesktop, () => window.matchMedia(DESKTOP_QUERY).matches, () => false);
  /* Desktopon ennyi szolgáltató látszik; görgetésre 9-esével nő. */
  const [visibleCount, setVisibleCount] = useState(BATCH);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  /* Lapváltáskor a lista tetejére ugrunk, hogy az új oldal az elejétől
     látszódjon (a lapozó a lista alján van). A görgetés csak az új oldal
     kirajzolása után indul: ha a kártyák cseréje előtt kezdődne, a lap
     magasságának változása az iOS Safarin félbeszakítaná. */
  const listTopRef = useRef<HTMLDivElement>(null);
  const scrollToListTop = useRef(false);
  const goToPage = (n: number) => {
    scrollToListTop.current = true;
    setCurrentPage(n);
  };
  useEffect(() => {
    if (!scrollToListTop.current) return;
    scrollToListTop.current = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = requestAnimationFrame(() => {
      const el = listTopRef.current;
      if (!el) return;
      /* A scroll-mt-24 helyett itt számolunk: a scrollIntoView a Safarin a
         ragadós fejléc alá is bebújhat. */
      const top = el.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [currentPage]);

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id ?? null));
  }, []);

  // A főoldali gyorskategória-csempék felől érkező szűrés fogadása, és a
  // mindenkori kategória visszajelzése a csempéknek (kiemeléshez).
  useEffect(() => {
    const h = (e: Event) => setCategory((e as CustomEvent<string>).detail ?? "");
    window.addEventListener("eskuvo:set-category", h);
    return () => window.removeEventListener("eskuvo:set-category", h);
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("eskuvo:category", { detail: category }));
  }, [category]);

  /* A főoldali mobilos kereső (ProvidersSectionTitle) szövege: név, kategória,
     megye és leírás alapján szűr, kis- és nagybetűtől, ékezettől függetlenül. */
  const [query, setQuery] = useState("");
  useEffect(() => {
    const h = (e: Event) => setQuery((e as CustomEvent<string>).detail ?? "");
    window.addEventListener("eskuvo:set-query", h);
    return () => window.removeEventListener("eskuvo:set-query", h);
  }, []);

  // Reset to first page when the result set or page size changes.
  const filterKey = JSON.stringify([category, county, sortBy, pageSize, query]);
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setCurrentPage(1);
    setVisibleCount(BATCH);
  }

  /* A listázás aktuális állapota. A szűrők a címsorba is bekerülnek, és a
     szolgáltatói kártyák linkjei is magukkal viszik – így a részletes
     profilról a Vissza gomb pontosan ide hoz vissza. A főoldalon a lista
     lentebb van, ezért oda horgonnyal térünk vissza. */
  const listQuery = useMemo(() => {
    const qs = new URLSearchParams();
    if (category) qs.set("category", category);
    if (county) qs.set("county", county);
    return qs.toString();
  }, [category, county]);

  /* A kártyák Vissza-címe a magot is viszi – de csak akkor, ha tényleg a
     véletlen sorrend van érvényben. A címsorba nem írjuk bele: ott a
     szűrők maradnak, a mag a linkekben utazik. */
  const backQuery = useMemo(() => {
    const qs = new URLSearchParams(listQuery);
    if (sortBy === "default") qs.set("sor", String(orderSeed));
    return qs.toString();
  }, [listQuery, sortBy, orderSeed]);

  const listUrl = `${pathname}${backQuery ? `?${backQuery}` : ""}${pathname === "/" ? "#szolgaltatok" : ""}`;

  useEffect(() => {
    // Csak a query stringet írjuk át – nincs újratöltés, a görgetés sem ugrik.
    const { pathname: path, search, hash } = window.location;
    const next = `${path}${listQuery ? `?${listQuery}` : ""}${hash}`;
    if (next !== `${path}${search}${hash}`) window.history.replaceState(null, "", next);
  }, [listQuery]);

  const categoryOptions = useMemo(
    () =>
      orderedCategories(categoryCounts)
        .filter((c) => c === HOUSE_CATEGORY || displayCount(c, categoryCounts) > 0)
        .map((c) => ({ value: c, label: `${CATEGORY_LABELS[c]} (${displayCount(c, categoryCounts)})` })),
    [categoryCounts],
  );

  const geoCounties = useMemo(() => (COUNTIES as readonly string[]).filter((c) => c !== "Országosan"), []);

  // Providers matching the category filter (used for county counts + county filtering).
  const byCategory = useMemo(
    () => (category ? providers.filter((p) => (p.categories ?? []).includes(category as ServiceCategory)) : providers),
    [providers, category],
  );

  // County counts within the current category selection (Országosan counts everywhere).
  // A saját digitális meghívónk minden megyében elérhető, ezért a Meghívók
  // között minden megye darabszáma eggyel több.
  const countyCounts = useMemo(() => {
    const m: Record<string, number> = {};
    if (category === HOUSE_CATEGORY) for (const c of geoCounties) m[c] = HOUSE_OFFER_COUNT;
    for (const p of byCategory) {
      const cos = (p.counties ?? []) as string[];
      if (cos.includes("Országosan")) {
        for (const c of geoCounties) m[c] = (m[c] ?? 0) + 1;
      } else {
        for (const c of cos) if (geoCounties.includes(c)) m[c] = (m[c] ?? 0) + 1;
      }
    }
    return m;
  }, [byCategory, geoCounties, category]);

  const countyList = countyQuery.trim()
    ? geoCounties.filter((c) => c.toLowerCase().includes(countyQuery.trim().toLowerCase()))
    : geoCounties;

  const filtered = useMemo(() => {
    const byCounty = county
      ? byCategory.filter((p) => (p.counties ?? []).includes(county) || (p.counties ?? []).includes("Országosan"))
      : byCategory;
    const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
    if (!words.length) return byCounty;
    return byCounty.filter((p) => {
      const haystack = normalizeSearch([
        p.full_name,
        ...(p.categories ?? []).map((c) => CATEGORY_LABELS[c as ServiceCategory] ?? c),
        ...(p.counties ?? []),
        p.description ?? "",
      ].join(" "));
      return words.every((w) => haystack.includes(w));
    });
  }, [byCategory, county, query]);

  const featured = useMemo(() => filtered.filter((p) => p.featured).sort((a, b) => tier(b.featured) - tier(a.featured)), [filtered]);
  const normal = useMemo(() => filtered.filter((p) => !p.featured), [filtered]);
  const shuffledNormal = useMemo(() => seededShuffle(normal, orderSeed), [normal, orderSeed]);
  const sortedNormal = sortBy === "default"
    ? shuffledNormal
    : [...normal].sort((a, b) =>
        sortBy === "rating" ? (b.average_rating ?? 0) - (a.average_rating ?? 0)
        : sortBy === "reviews" ? (b.review_count ?? 0) - (a.review_count ?? 0)
        : (b.view_count ?? 0) - (a.view_count ?? 0),
      );

  const countyOptions = geoCounties.map((c) => ({ value: c, label: `${c} (${countyCounts[c] ?? 0})` }));

  /* A Meghívók között a saját digitális meghívónk is ott van: a lista élére
     kerül egy kiemelt sávként, és a darabszám is számol vele. */
  const showHouseOffer = category === HOUSE_CATEGORY && !query;
  const resultCount = filtered.length + (showHouseOffer ? HOUSE_OFFER_COUNT : 0);
  /* A főoldali szekciócím a darabszámot is mutatja (lásd
     ProvidersSectionTitle). */
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("eskuvo:count", { detail: resultCount }));
  }, [resultCount]);
  const gridCls = viewMode === "list" ? "flex flex-col gap-3" : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5";

  // Pagination counts featured + normal together; featured stay at the front.
  const combined = [...featured, ...sortedNormal];
  const totalPages = Math.max(1, Math.ceil(combined.length / pageSize));
  const page = Math.min(currentPage, totalPages);
  /* Desktopon folyamatos lista (az első visibleCount elem), mobilon lapozás. */
  const pageItems = isDesktop ? combined.slice(0, visibleCount) : combined.slice((page - 1) * pageSize, page * pageSize);
  const hasMore = isDesktop && visibleCount < combined.length;
  /* A meghívó-ajánlat a lista (mobilon az első oldal) legelső helyén áll. */
  const houseOfferHere = showHouseOffer && (isDesktop || page === 1);
  const pageNumbers = ((): (number | "…")[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages: (number | "…")[] = [1];
    if (page > 3) pages.push("…");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
    if (page < totalPages - 2) pages.push("…");
    pages.push(totalPages);
    return pages;
  })();

  /* A lapozó a lista alján. */
  /* A lista aljához érve jön a következő 9 (kicsivel előtte indul, hogy
     ne kelljen várni rá, de nem előre). */
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setVisibleCount((c) => c + BATCH); },
      { rootMargin: "0px 0px 120px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, visibleCount]);

  /* A profilról visszatérve (#provider-<id> horgony) a kártya a 9. utáni
     is lehet: annyit töltünk be, hogy látsszon, és odagörgetünk. */
  const anchorDone = useRef(false);
  const combinedIds = combined.map((p) => p.id).join(",");
  useEffect(() => {
    if (!isDesktop || anchorDone.current) return;
    const m = window.location.hash.match(/^#provider-(.+)$/);
    if (!m) { anchorDone.current = true; return; }
    const idx = combinedIds.split(",").indexOf(m[1]);
    if (idx < 0) { anchorDone.current = true; return; }
    if (idx >= visibleCount) {
      const need = Math.ceil((idx + 1) / BATCH) * BATCH;
      const raf = requestAnimationFrame(() => setVisibleCount(need));
      return () => cancelAnimationFrame(raf);
    }
    anchorDone.current = true;
    requestAnimationFrame(() => document.getElementById(`provider-${m[1]}`)?.scrollIntoView({ block: "center" }));
  }, [isDesktop, combinedIds, visibleCount]);

  const renderPager = (className: string) => totalPages > 1 ? (
    <div className={`flex items-center gap-1 flex-wrap ${className}`}>
      <button
        onClick={() => goToPage(Math.max(1, page - 1))}
        disabled={page === 1}
        className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
        aria-label="Előző oldal"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pageNumbers.map((n, i) =>
        n === "…" ? (
          <span key={`e-${i}`} className="px-2 text-gray-400 select-none">…</span>
        ) : (
          <button
            key={n}
            onClick={() => goToPage(n)}
            className={`min-w-[36px] h-9 px-2 rounded-full border text-sm font-medium transition-colors cursor-pointer ${page === n ? "tile-cta border-[#84AAA6] text-white" : "border-gray-200 text-gray-700 hover:bg-gray-50"}`}
          >
            {n}
          </button>
        ),
      )}
      <button
        onClick={() => goToPage(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
        aria-label="Következő oldal"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  ) : null;

  const pillCls = (active: boolean) =>
    cn(
      "px-3 py-1.5 rounded-full text-sm font-medium border transition-colors cursor-pointer",
      active ? "bg-[#84AAA6] text-white border-[#84AAA6]" : "bg-white text-gray-700 border-gray-300 hover:border-[#84AAA6] hover:text-[#84AAA6]",
    );

  return (
    <div>
      {/* A főoldalon nincs bevezető szöveg: a megyeszűrő magáért beszél. */}
      {!hideCategoryPills && (
        <p className="text-base text-gray-700 mb-5">Válassz kategóriát és szűrj megyék szerint</p>
      )}
      <div className="flex flex-col lg:flex-row gap-8 lg:items-start">
      {/* Desktop county sidebar (left, full height) */}
      <aside className="hidden lg:block lg:w-64 shrink-0">
        <div className="bg-white border border-gray-200 rounded-xl p-5 sticky top-24">
          <h2 className="font-semibold text-gray-900 mb-3">Szűrés megye szerint</h2>
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            <input
              type="text"
              value={countyQuery}
              onChange={(e) => setCountyQuery(e.target.value)}
              placeholder="Megye keresése..."
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-base text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#84AAA6] focus:border-transparent"
            />
          </div>
          <div className="space-y-0.5">
            <button
              onClick={() => setCounty("")}
              className={cn("w-full flex items-center justify-between text-left px-3 py-1.5 rounded-lg text-base transition-colors", !county ? "bg-[#84AAA6] text-white font-medium" : "text-gray-900 hover:bg-[#84AAA6]/10 hover:text-[#84AAA6]")}
            >
              Összes megye
            </button>
            {countyList.map((c) => (
              <button
                key={c}
                onClick={() => setCounty(county === c ? "" : c)}
                className={cn("w-full flex items-center justify-between text-left px-3 py-1.5 rounded-lg text-base transition-colors", county === c ? "bg-[#84AAA6] text-white font-medium" : "text-gray-900 hover:bg-[#84AAA6]/10 hover:text-[#84AAA6]")}
              >
                <span className="truncate">{c}</span>
                <span className={cn("text-sm shrink-0 ml-2", county === c ? "text-white/80" : "text-gray-400")}>({countyCounts[c] ?? 0})</span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 min-w-0">
        {/* Desktop category filter — all categories visible & selectable (pills). */}
        {!hideCategoryPills && (
          <div className="hidden lg:flex flex-wrap gap-2 mb-5">
            <button onClick={() => setCategory("")} className={pillCls(!category)}>Összes kategória</button>
            {categoryOptions.map((opt) => (
              <button key={opt.value} onClick={() => setCategory(category === opt.value ? "" : opt.value)} className={pillCls(category === opt.value)}>
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* ── Controls ── */}
        <div ref={listTopRef} className="mb-6 scroll-mt-24">
          {/* Desktop: count left, page size + view + sort right */}
          <div className="hidden lg:flex items-center justify-between gap-3">
            {/* A főoldalon itt áll a szekció címe (Összes szolgáltató, ill. a
                kategória neve) a darabszámmal; mobilon a ProvidersSectionTitle
                mutatja a lista fölött. */}
            {hideCategoryPills ? (
              <h2 className="text-[24px] font-bold text-gray-900">
                {CATEGORY_LABELS[category as ServiceCategory] ?? "Összes szolgáltató"}
                <span className="font-semibold text-gray-500"> ({resultCount})</span>
              </h2>
            ) : (
              <p className="text-lg text-gray-900">{resultCount} szolgáltató</p>
            )}
            <div className="flex items-stretch gap-2">
              <ViewToggle viewMode={viewMode} setViewMode={setViewMode} />
              <SortDropdown sortBy={sortBy} setSortBy={setSortBy} />
            </div>
          </div>

          {/* Mobile: category + county (full), then view + sort + page size
              filling one row. A főoldalon a kategória-legördülő csak a Szűrő
              gombra nyílik ki, a megyeszűrő mindig látszik. */}
          <div className="lg:hidden space-y-2">
            {/* A főoldalon a kategória-legördülő (darabszámokkal) is a Szűrő
                gombra jelenik meg, a megyeszűrő fölött; a választás a
                gyorskategória-csempékkel és a szekciócímmel szinkronban marad
                (eskuvo:category esemény). */}
            {(!hideCategoryPills || filterOpen) && (
              <FilterSelect value={category} onChange={setCategory} options={categoryOptions} placeholder="Összes kategória" fullWidthMobile />
            )}
            {/* A megyeszűrő mindig látszik; a Szűrő gomb a kategória-
                legördülőt nyitja. */}
            <FilterSelect value={county} onChange={setCounty} options={countyOptions} placeholder="Összes megye" fullWidthMobile />
            <div className="grid grid-cols-[auto_1fr_auto] items-stretch gap-2">
              <ViewToggle viewMode={viewMode} setViewMode={setViewMode} />
              <SortDropdown sortBy={sortBy} setSortBy={setSortBy} fill />
              <PageSizeSelect pageSize={pageSize} setPageSize={setPageSize} />
            </div>
          </div>
        </div>

        {resultCount === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <SearchX className="h-12 w-12 text-[#84AAA6] mb-4" strokeWidth={1.5} />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Nincs találat</h3>
            <p className="text-gray-900 text-lg">
              {query ? <>A(z) „{query}” keresésre nincs szolgáltató a kiválasztott szűrőkkel.</> : "A kiválasztott szűrőkre egyelőre nincs szolgáltató."}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile: result count above the list – a főoldalon nem kell, ott
                a darabszám a szekció címében van. */}
            {!hideCategoryPills && <p className="lg:hidden text-lg text-gray-900 mb-4">{resultCount} szolgáltató</p>}
            {/* Egyetlen lista, címsorok nélkül: elöl a saját meghívó-ajánlatunk,
                utána a kiemelt szolgáltatók (a kártyájukon a „Kiemelt
                szolgáltató" címkével), majd a többiek. */}
            <div className={gridCls}>
              {houseOfferHere && <MeghivoPromoCard listView={viewMode === "list"} />}
              {pageItems.map((p) => (
                viewMode === "list" ? (
                  <ProviderRow key={p.id} provider={p} isOwner={!!currentUserId && currentUserId === p.user_id} backTo={listUrl} />
                ) : (
                  <ProviderTile key={p.id} provider={p} isOwner={!!currentUserId && currentUserId === p.user_id} backTo={listUrl} />
                )
              ))}
            </div>

            {/* Mobilon lapozó, desktopon görgetésre töltődik a következő 9. */}
            {!isDesktop && renderPager("justify-center mt-8")}
            {hasMore && (
              <div ref={loadMoreRef} className="mt-8 flex justify-center" aria-live="polite">
                <span className="inline-flex items-center gap-2 text-sm text-gray-500">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#84AAA6]/30 border-t-[#84AAA6]" />
                  További szolgáltatók betöltése…
                </span>
              </div>
            )}
          </>
        )}
      </div>
      </div>
    </div>
  );
}
