"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, LayoutGrid, SearchX } from "lucide-react";
import { HungaryMap, MAP_ASPECT } from "./hungary-map";
import { SettlementSearch } from "./settlement-search";
import { MeghivoPromoCard } from "@/components/providers/meghivo-promo-card";
import { ProviderRow } from "@/components/providers/provider-tile";
import { FilterSelect } from "@/components/providers/providers-content";
import { displayCount, HOUSE_CATEGORY, HOUSE_OFFER_COUNT, orderedCategories } from "@/lib/categories";
import { MAP_COUNTIES } from "@/lib/hungary-map";
import { loadSettlements, type Settlement } from "@/lib/settlements";
import { createClient } from "@/lib/supabase/client";
import { CATEGORY_LABELS, COUNTIES, type Provider, type ServiceCategory } from "@/lib/types";

const NATIONWIDE = "Országosan";
const PAGE = 10;

const tier = (f: Provider["featured"]) => (f === "gold" ? 3 : f === "teal" ? 2 : f === "silver" ? 1 : 0);
const isNationwide = (p: Provider) => (p.counties ?? []).includes(NATIONWIDE);

/**
 * Térképes keresés: alapból a teljes térkép látszik. Ha a látogató megyét
 * választ (a térképen, a legördülőben vagy egy településre keresve), a
 * térkép helyére a megye szolgáltatóinak listája kerül. A listanézettel
 * egyezően az országosan vállalók minden megyében számítanak.
 */
export function ProvidersMap({ providers, categoryCounts }: { providers: Provider[]; categoryCounts: Record<string, number> }) {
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

  /* Profilról visszatérve a kártya csak a kirajzolás után létezik. */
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
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        {county && (
          <button
            type="button"
            onClick={() => changeCounty("")}
            className="btn-chat inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-[15px] font-semibold"
          >
            <ArrowLeft className="h-4 w-4" /> Teljes térkép
          </button>
        )}
        <SettlementSearch onSelect={(s) => changeCounty(s.county, s)} className="sm:w-64" />
        <FilterSelect value={category} onChange={changeCategory} options={categoryOptions} placeholder="Összes kategória" fullWidthMobile />
        <FilterSelect value={county} onChange={changeCounty} options={countyOptions} placeholder="Összes megye" fullWidthMobile />
        <a
          href={`/${query ? `?${query}` : ""}#szolgaltatok`}
          className="btn-chat inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-[15px] font-semibold sm:ml-auto"
        >
          <LayoutGrid className="h-4 w-4" /> Listás nézet
        </a>
      </div>

      {!county ? (
        /* A szélesség korlátja miatt a térkép a fejléc alatt egyben elfér. */
        <div className="mx-auto w-full" style={{ maxWidth: `max(20rem, calc((100svh - 6rem) * ${MAP_ASPECT.toFixed(3)}))` }}>
          <div className="-mx-2 sm:mx-0">
            <HungaryMap onSelectCounty={changeCounty} counts={counts} />
          </div>
          <p className="mt-3 text-sm text-gray-600">
            Válassz megyét a szolgáltatókhoz. A számok az országosan vállaló szolgáltatókat is tartalmazzák.
          </p>
        </div>
      ) : (
        <section aria-live="polite">
          <h2 className="mb-4 text-[20px] font-bold text-gray-900">
            {county === NATIONWIDE ? "Országosan vállalók" : place ? `${place.name} – ${county}` : county}
            <span className="font-semibold text-gray-500"> ({total})</span>
          </h2>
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
  );
}
