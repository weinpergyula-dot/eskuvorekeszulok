"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Loader2, Map as MapIcon } from "lucide-react";
import { SettlementSearch } from "@/components/map/settlement-search";
import type { Settlement } from "@/lib/settlements";
import { cn } from "@/lib/utils";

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

/**
 * A főoldal „Szolgáltatók település alapján” gombja: településkeresőt nyit, a választott
 * település megyéjének szolgáltatóihoz visz. Amíg az oldal tölt, a háttér
 * elsötétül, és töltésjelzés látszik.
 */
export function MapViewButton() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState<Settlement | null>(null);
  const panelId = useId();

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
    /* Rövid várakozás, hogy a töltésjelzés a lapváltás előtt kirajzolódjon. */
    setTimeout(() => window.location.assign(searchHref(s)), 50);
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="btn-chat flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-base font-bold lg:gap-1.5 lg:px-2 lg:text-[15px]"
      >
        <MapIcon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
        Szolgáltatók település alapján
        <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div id={panelId} className="mt-2 rounded-xl border border-gray-200 bg-white p-3">
          <SettlementSearch autoFocus onSelect={select} />
        </div>
      )}
      {loading && createPortal(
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
      )}
    </div>
  );
}
