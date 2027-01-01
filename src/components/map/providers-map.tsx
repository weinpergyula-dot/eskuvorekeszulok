"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUp, LayoutGrid, MapPin, SearchX, X } from "lucide-react";
import { HungaryMap, MAP_ASPECT } from "./hungary-map";
import { SettlementSearch } from "./settlement-search";
import { MeghivoPromoCard } from "@/components/providers/meghivo-promo-card";
import { ProviderRow } from "@/components/providers/provider-tile";
import { FilterSelect } from "@/components/providers/providers-content";
import { displayCount, HOUSE_CATEGORY, HOUSE_OFFER_COUNT, orderedCategories } from "@/lib/categories";
import { MAP_COUNTIES } from "@/lib/hungary-map";
import { loadSettlements, type Settlement } from "@/lib/settlements";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { CATEGORY_LABELS, COUNTIES, type Provider, type ServiceCategory } from "@/lib/types";

const NATIONWIDE = "Országosan";
const PAGE = 10;

const tier = (f: Provider["featured"]) => (f === "gold" ? 3 : f === "teal" ? 2 : f === "silver" ? 1 : 0);
const isNationwide = (p: Provider) => (p.counties ?? []).includes(NATIONWIDE);

/** Finom görgetés; csökkentett mozgásnál azonnali ugrás. */
function scrollToElement(el: HTMLElement | null) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
}

/**
 * Térképes keresés: a teljes térkép mindig látszik. A megye a térképen, a
 * legördülőben vagy egy településre keresve választható: a térképen
 * besötétedik, a szűrők alatt megjelennek a szolgáltatói, és az oldal
 * odagörget. A listanézettel egyezően az országosan vállalók minden megyében
 * számítanak.
 */
export function ProvidersMap({
  providers,
  categoryCounts,
  background,
}: {
  providers: Provider[];
  categoryCounts: Record<string, number>;
  /** A térkép teljes szélességű sávjának színe. */
  background: string;
}) {
  const searchParams = useSearchParams();
  const [category, setCategory] = useState(() => {
    const c = searchParams.get("category") ?? "";
    return c in CATEGORY_LABELS ? c : "";
  });
  const [county, setCounty] = useState(() => {
    const c = searchParams.get("county") ?? "";
    return (COUNTIES as readonly string[]).includes(c) ? c : "";
  });
  /* A kibontott lista hossza a profil-linkekkel utazik, hogy a Vissza gomb
     ugyanahhoz a kártyához hozhasson. */
  const [visible, setVisible] = useState(() => {
    const n = Number(searchParams.get("mutat"));
    return Number.isInteger(n) && n > PAGE ? n : PAGE;
  });
  /* A keresett település a lista címében szerepel. A címsorból érkező nevet
     előbb a településlistával ellenőrizzük. */
  const [placeName, setPlaceName] = useState(() => searchParams.get("telepules") ?? "");
  const [place, setPlace] = useState<Settlement | null>(null);
  useEffect(() => {
    if (!placeName || place) return;
    let cancelled = false;
    loadSettlements()
      .then((all) => {
        if (cancelled) return;
        const found = all.find((s) => s.name === placeName && s.county === county);
        if (found) setPlace(found);
        else setPlaceName("");
      })
      .catch(() => {}); // a lista a település neve nélkül is használható
    return () => { cancelled = true; };
  }, [placeName, place, county]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id ?? null));
  }, []);

  /* A választás után a kereső helyén a kiválasztott hely áll; a Módosítom
     gomb hozza vissza a mezőt. */
  const [editing, setEditing] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  /* Minden megyeválasztás növeli, így ugyanarra a megyére újra kattintva is
     a listához görgetünk – de csak az új lista kirajzolása után. */
  const [selection, setSelection] = useState(0);
  useEffect(() => {
    if (!selection) return;
    const frame = requestAnimationFrame(() => scrollToElement(listRef.current));
    return () => cancelAnimationFrame(frame);
  }, [selection]);

  /* Profilról visszatérve a kártyához, a főoldali keresőből (#lista) a
     listához görgetünk; ezek csak a kirajzolás után léteznek. */
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  const changeCategory = (c: string) => { setCategory(c); setVisible(PAGE); };
  const changeCounty = (c: string, s: Settlement | null = null) => {
    setCounty(c);
    setPlace(s);
    setPlaceName(s?.name ?? "");
    setVisible(PAGE);
    setEditing(false);
    if (c) setSelection((n) => n + 1);
  };

  const query = useMemo(() => {
    const qs = new URLSearchParams();
    if (category) qs.set("category", category);
    if (county) qs.set("county", county);
    return qs.toString();
  }, [category, county]);
  /* A település csak a térkép címében szerepel, a listanézet nem ismeri. */
  const mapQuery = useMemo(() => {
    const qs = new URLSearchParams(query);
    if (place) qs.set("telepules", place.name);
    return qs.toString();
  }, [query, place]);

  useEffect(() => {
    const { pathname, search } = window.location;
    if (placeName && !place) return; // a település még töltődik
    const next = mapQuery ? `?${mapQuery}` : "";
    if (next !== search) window.history.replaceState(null, "", `${pathname}${next}`);
  }, [mapQuery, placeName, place]);

  const backQuery = new URLSearchParams(mapQuery);
  if (visible > PAGE) backQuery.set("mutat", String(visible));
  const backTo = `/terkep${backQuery.size ? `?${backQuery}` : ""}`;

  /* Kiemeltek elöl, utána a kiszolgálótól kapott (legújabb elöl) sorrend. */
  const byCategory = useMemo(
    () =>
      providers
        .filter((p) => !category || (p.categories ?? []).includes(category as ServiceCategory))
        .sort((a, b) => tier(b.featured) - tier(a.featured)),
    [providers, category],
  );
  const nationwide = useMemo(() => byCategory.filter(isNationwide), [byCategory]);

  /* A megyét külön megjelölők elöl, az országosak utánuk. */
  const providersByCounty = useMemo(() => {
    const m: Record<string, Provider[]> = {};
    for (const { name } of MAP_COUNTIES) {
      m[name] = [...byCategory.filter((p) => !isNationwide(p) && (p.counties ?? []).includes(name)), ...nationwide];
    }
    return m;
  }, [byCategory, nationwide]);

  /* A saját digitális meghívónk minden megyében elérhető. */
  const house = category === HOUSE_CATEGORY ? HOUSE_OFFER_COUNT : 0;
  const counts = useMemo(
    () => Object.fromEntries(Object.entries(providersByCounty).map(([name, list]) => [name, list.length + house])),
    [providersByCounty, house],
  );

  const list = county === NATIONWIDE ? nationwide : providersByCounty[county] ?? [];
  const total = list.length + house;

  const categoryOptions = useMemo(
    () =>
      orderedCategories(categoryCounts)
        .filter((c) => displayCount(c, categoryCounts) > 0)
        .map((c) => ({ value: c, label: `${CATEGORY_LABELS[c]} (${displayCount(c, categoryCounts)})` })),
    [categoryCounts],
  );
  const countyOptions = [
    { value: NATIONWIDE, label: `Országosan vállalók (${nationwide.length + house})` },
    ...COUNTIES.filter((c) => c !== NATIONWIDE).map((c) => ({ value: c, label: `${c} (${counts[c] ?? 0})` })),
  ];

  return (
    <div>
      {/* Térkép: színes sáv, alul elválasztó vonallal */}
      <div className="border-b border-[#84AAA6]/50 pb-6 pt-1 sm:pb-8" style={{ backgroundColor: background }}>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Desktopon a térkép üres bal felső sarkában, mobilon fölötte */}
          <a
            href={`/${category ? `?${new URLSearchParams({ category })}` : ""}#szolgaltatok`}
            className="btn-chat z-10 mb-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[15px] font-semibold lg:absolute lg:left-8 lg:top-2 lg:mb-0"
          >
            <LayoutGrid className="h-4 w-4" /> Listás nézet
          </a>
          {/* A szélesség korlátja miatt a térkép a fejléc alatt egyben elfér. */}
          <div
            ref={mapRef}
            className="mx-auto w-full scroll-mt-20"
            style={{ maxWidth: `max(20rem, calc((100svh - 6rem) * ${MAP_ASPECT.toFixed(3)}))` }}
          >
            <div className="-mx-2 sm:mx-0">
              <HungaryMap county={county} onSelectCounty={changeCounty} counts={counts} />
            </div>
            <p className="mt-3 text-sm text-gray-600">
              A számok az országosan vállaló szolgáltatókat is tartalmazzák.
            </p>
          </div>
        </div>
      </div>

      {/* Szűrők és a kiválasztott megye szolgáltatói */}
      <div
        ref={listRef}
        id="lista"
        className={cn(
          "mx-auto max-w-7xl scroll-mt-16 px-4 pb-10 pt-6 sm:px-6 sm:pb-16 sm:pt-8 lg:px-8",
          /* Kevés találatnál is legyen elég hely, hogy a lista a képernyő
             tetejére görgethessen. */
          county && "min-h-[calc(100svh-4rem)]",
        )}
      >
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {county && !editing ? (
            <div className="flex items-center gap-2 rounded-xl border border-[#84AAA6]/50 bg-[#F0F6F5] py-1 pl-3 pr-1 text-base text-gray-900">
              <MapPin className="h-4 w-4 shrink-0 text-[#5C8480]" />
              <span className="min-w-0 flex-1 truncate font-semibold">
                {county === NATIONWIDE ? "Országosan vállalók" : place?.name ?? county}
                {place && place.name !== county && <span className="font-normal text-gray-600">, {county}</span>}
              </span>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="shrink-0 rounded-lg px-2 py-1 text-[15px] font-semibold text-[#4A726E] underline underline-offset-2 hover:text-[#2D5854]"
              >
                Módosítom
              </button>
              <button
                type="button"
                onClick={() => changeCounty("")}
                aria-label="Választás törlése"
                title="Választás törlése"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-gray-500 hover:text-gray-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <SettlementSearch autoFocus={editing} onSelect={(s) => changeCounty(s.county, s)} className="min-w-0 flex-1 sm:w-64 sm:flex-none" />
              {editing && (
                <button type="button" onClick={() => setEditing(false)} className="shrink-0 px-2 py-1 text-[15px] font-semibold text-[#4A726E] hover:text-[#2D5854]">
                  Mégse
                </button>
              )}
            </div>
          )}
          <FilterSelect value={category} onChange={changeCategory} options={categoryOptions} placeholder="Összes kategória" fullWidthMobile className="sm:w-80" />
          {/* Megyeszűrő csak választás előtt; utána a térképen vagy a
              Módosítom gombbal lehet váltani. */}
          {!county && (
            <FilterSelect value={county} onChange={changeCounty} options={countyOptions} placeholder="Összes megye" fullWidthMobile className="sm:w-72" />
          )}
        </div>

        {!county ? (
          <p className="py-10 text-center text-base text-gray-600">
            Válassz megyét a térképen, vagy keress rá egy településre a szolgáltatók listájához.
          </p>
        ) : (
          <section aria-live="polite">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-[20px] font-bold text-gray-900">
                Elérhető szolgáltatók
                <span className="font-semibold text-gray-500"> ({total})</span>
              </h2>
              <button
                type="button"
                onClick={() => scrollToElement(mapRef.current)}
                className="btn-chat inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[15px] font-semibold"
              >
                <ArrowUp className="h-4 w-4" /> Térkép
              </button>
            </div>
            {total === 0 ? (
              <div className="flex flex-col items-center py-12 text-center">
                <SearchX className="mb-3 h-10 w-10 text-[#84AAA6]" strokeWidth={1.5} />
                <p className="text-base text-gray-900">A kiválasztott szűrőkre egyelőre nincs szolgáltató.</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
                  {house > 0 && <MeghivoPromoCard listView />}
                  {list.slice(0, visible).map((p) => (
                    <ProviderRow key={p.id} provider={p} isOwner={!!currentUserId && currentUserId === p.user_id} backTo={backTo} />
                  ))}
                </div>
                {list.length > visible && (
                  <button
                    type="button"
                    onClick={() => setVisible((v) => v + PAGE)}
                    className="btn-chat mx-auto mt-5 block h-11 w-full rounded-full text-[15px] font-semibold sm:w-72"
                  >
                    Továbbiak ({list.length - visible})
                  </button>
                )}
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
