"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Loader2, Map as MapIcon } from "lucide-react";
import { SettlementSearch } from "@/components/map/settlement-search";
import type { Settlement } from "@/lib/settlements";
import { cn } from "@/lib/utils";

/** A töltésjelzés legalább ennyi ideig látszik, hogy el lehessen olvasni. */
const MIN_LOADING_MS = 2000;

/** A térképes keresés címe; a listán beállított kategóriaszűrőt (a
    ProvidersContent a címsorban tartja) átviszi. */
function searchHref({ name, county }: Settlement) {
  const qs = new URLSearchParams();
  const category = new URLSearchParams(window.location.search).get("category");
  if (category) qs.set("category", category);
  qs.set("county", county);
  qs.set("telepules", name);
  return `/terkep?${qs}#lista`;
}

/** A választott település megyéjének szolgáltatóihoz visz. Amíg az oldal tölt,
    a háttér elsötétül, és töltésjelzés látszik (`overlay`). */
function useGoToSettlement() {
  const [loading, setLoading] = useState<Settlement | null>(null);

  /* A böngésző Vissza gombjával visszatérve (bfcache), vagy ha a betöltés
     megszakadt, ne ragadjon kint a töltésjelzés. */
  useEffect(() => {
    if (!loading) return;
    const clear = () => setLoading(null);
    window.addEventListener("pageshow", clear);
    const timer = setTimeout(clear, 20000);
    return () => {
      window.removeEventListener("pageshow", clear);
      clearTimeout(timer);
    };
  }, [loading]);

  const select = (s: Settlement) => {
    setLoading(s);
    setTimeout(() => window.location.assign(searchHref(s)), MIN_LOADING_MS);
  };

  const overlay = loading && createPortal(
    <div className="fixed inset-0 z-[9990] grid place-items-center bg-black/50 px-6">
      <div role="status" className="flex flex-col items-center gap-3 rounded-2xl bg-white px-8 py-6 text-center shadow-xl">
        <Loader2 className="h-9 w-9 animate-spin text-[#5C8480]" />
        <p className="text-base text-gray-900">
          Szolgáltatók betöltése
          <span className="block text-[18px] font-bold">{loading.name}</span>
        </p>
      </div>
    </div>,
    document.body,
  );

  return { select, overlay };
}

/** Mobilon: „Keress település alapján” gomb, ami kinyitja a településkeresőt. */
export function MapViewButton() {
  const [open, setOpen] = useState(false);
  const { select, overlay } = useGoToSettlement();
  const panelId = useId();

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="btn-chat flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-base font-bold"
      >
        <MapIcon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
        Keress település alapján
        <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div id={panelId} className="mt-2 rounded-xl border border-gray-200 bg-white p-3">
          <SettlementSearch autoFocus onSelect={select} />
        </div>
      )}
      {overlay}
    </div>
  );
}

const CITIES: Settlement[] = [
  { name: "Budapest", county: "Budapest" },
  { name: "Debrecen", county: "Hajdú-Bihar" },
  { name: "Szeged", county: "Csongrád-Csanád" },
  { name: "Győr", county: "Győr-Moson-Sopron" },
  { name: "Pécs", county: "Baranya" },
  { name: "Miskolc", county: "Borsod-Abaúj-Zemplén" },
];

/** „Hol lesz az esküvő?” sáv: mindig látható településkereső, alatta a
    nagyvárosok gyorsgombjai. */
export function SettlementPanel() {
  const { select, overlay } = useGoToSettlement();

  return (
    <div className="rounded-[28px] bg-[#F0F6F5] px-4 py-6 text-center sm:px-8 sm:py-7">
      <h2 className="text-[20px] font-bold text-gray-900 sm:text-[22px]">Hol lesz az esküvő?</h2>
      <p className="mt-1 text-base text-gray-600">
        Írd be a települést, és megmutatjuk, kik vállalnak ott esküvőt.
      </p>
      <SettlementSearch large onSelect={select} className="mx-auto mt-4 max-w-xl text-left" />
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {CITIES.map((c) => (
          <button
            key={c.name}
            type="button"
            onClick={() => select(c)}
            className="cursor-pointer rounded-full border border-[#84AAA6]/50 bg-white px-4 py-2 text-[15px] leading-tight text-[#4A726E] transition-colors hover:bg-[#E1ECEA]"
          >
            {c.name}
          </button>
        ))}
      </div>
      {overlay}
    </div>
  );
}
