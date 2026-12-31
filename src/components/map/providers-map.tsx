"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, LayoutGrid, MapPin, SearchX, Star, X } from "lucide-react";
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
 * Térképes keresés: alapból csak a térkép látszik. A megye a térképen, a
 * legördülőben vagy egy településre keresve választható; a térkép ráközelít,
 * a szolgáltatók pedig alatta jelennek meg. A listanézettel egyezően az
 * országosan vállalók minden megyében számítanak.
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
  /* A keresett település: a térképen jelölő mutatja. A címből érkező név
     helye csak a településlista betöltése után ismert. */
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
      .catch(() => {}); // jelölő nélkül is használható a térkép
    return () => { cancelled = true; };
  }, [placeName, place, county]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id ?? null));
  }, []);

  /* Profilról visszatérve a kártya csak a kirajzolás után létezik. */
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  const changeCategory = (c: string) => { setCategory(c); setVisible(PAGE); setActiveId(null); };
  const changeCounty = (c: string, s: Settlement | null = null) => {
    setCounty(c);
    setPlace(s);
    setPlaceName(s?.name ?? "");
    setVisible(PAGE);
    setActiveId(null);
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
  const active = list.find((p) => p.id === activeId);
  const spots = MAP_COUNTIES.find((c) => c.name === county)?.spots.length ?? 0;
  const notPinned = spots ? Math.max(0, list.length - spots) : 0;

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
        {spots > 0 && (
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

      <div>
        {/* A szélesség korlátja miatt a térkép a fejléc alatt egyben elfér. */}
        <div className="mx-auto w-full" style={{ maxWidth: `max(20rem, calc((100svh - 6rem) * ${MAP_ASPECT.toFixed(3)}))` }}>
          <div className="relative -mx-2 sm:mx-0">
            <HungaryMap
              county={county}
              place={place}
              onSelectCounty={changeCounty}
              providersByCounty={providersByCounty}
              counts={counts}
              activeProviderId={activeId}
              onSelectProvider={(id) => setActiveId(id === activeId ? null : id)}
            />
          </div>

          {active && <ActiveCard provider={active} backTo={backTo} onClose={() => setActiveId(null)} />}

          <p className="mt-3 text-sm text-gray-600">
            {spots > 0
              ? <>A jelölők a vállalási megyét mutatják, nem pontos címet.{notPinned > 0 && ` További ${notPinned} szolgáltató a listában.`}</>
              : "Válassz megyét a szolgáltatókhoz. A számok az országosan vállaló szolgáltatókat is tartalmazzák."}
          </p>
        </div>

        {county && <section aria-live="polite" className="mt-8">
          <h2 className="mb-4 text-[20px] font-bold text-gray-900">
            {county === NATIONWIDE ? "Országosan vállalók" : placeName ? `${placeName} – ${county}` : county}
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
        </section>}
      </div>
    </div>
  );
}

/* A térképen megérintett jelölő szolgáltatója, közvetlenül a térkép alatt. */
function ActiveCard({ provider, backTo, onClose }: { provider: Provider; backTo: string; onClose: () => void }) {
  const counties = provider.counties ?? [];
  const rating = provider.average_rating ?? 0;
  const image = provider.avatar_url || provider.gallery_urls?.[0];
  return (
    <div className="mt-3 flex items-center gap-3 rounded-[22px] bg-white p-3 ring-1 ring-[#84AAA6]/40 shadow-[0_16px_34px_-24px_rgba(20,45,42,0.5)]">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#EEF3F2] font-heading text-xl font-bold text-[#84AAA6]">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="h-full w-full object-cover" />
        ) : (
          provider.full_name.charAt(0)
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C8480]">
          {(provider.categories ?? []).slice(0, 2).map((c) => CATEGORY_LABELS[c] ?? c).join(" · ")}
        </p>
        <h3 className="truncate font-heading text-[17px] font-bold text-[#262626]">{provider.full_name}</h3>
        <p className="flex items-center gap-2.5 text-[13px] text-gray-600">
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{counties[0]}{counties.length > 1 && ` +${counties.length - 1}`}</span>
          </span>
          <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-current" />{rating > 0 ? rating.toFixed(1) : "Új"}</span>
        </p>
      </div>
      <a
        href={`/providers/${provider.id}?from=${encodeURIComponent(backTo)}`}
        aria-label={`${provider.full_name} megnézése`}
        className="tile-cta flex h-10 shrink-0 items-center gap-2 rounded-full px-3 text-[14px] font-semibold sm:px-4"
      >
        <span className="hidden sm:inline">Megnézem</span> <ArrowRight className="h-4 w-4" />
      </a>
      <button type="button" onClick={onClose} aria-label="Bezárás" className="shrink-0 p-1 text-gray-500 hover:text-gray-800">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
