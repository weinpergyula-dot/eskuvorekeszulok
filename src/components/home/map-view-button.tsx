"use client";

import { useId, useState } from "react";
import { ChevronDown, Map as MapIcon } from "lucide-react";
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
 * A főoldal „Térképes keresés” gombja: településkeresőt nyit, a választott
 * település megyéjének szolgáltatóihoz visz.
 */
export function MapViewButton() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="btn-chat flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-base font-bold"
      >
        <MapIcon className="h-5 w-5" strokeWidth={1.75} />
        Térképes keresés
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div id={panelId} className="mt-2 rounded-xl border border-gray-200 bg-white p-3">
          <SettlementSearch
            autoFocus
            onSelect={(s) => window.location.assign(searchHref(s))}
          />
        </div>
      )}
    </div>
  );
}
