"use client";

import { useId, useState } from "react";
import { ArrowRight, ChevronDown, Map as MapIcon } from "lucide-react";
import { SettlementSearch } from "@/components/map/settlement-search";
import { cn } from "@/lib/utils";

/** A térkép címe; a listán beállított kategóriaszűrőt (a ProvidersContent a
    címsorban tartja) mindig átviszi. */
function mapHref(params: Record<string, string>) {
  const qs = new URLSearchParams();
  const category = new URLSearchParams(window.location.search).get("category");
  if (category) qs.set("category", category);
  for (const [key, value] of Object.entries(params)) qs.set(key, value);
  return `/terkep${qs.size ? `?${qs}` : ""}`;
}

/**
 * A főoldal „Térképes keresés” gombja: településkeresőt nyit, a választott
 * település megyéjének térképére és szolgáltatóihoz visz.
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
            onSelect={(s) => window.location.assign(mapHref({ county: s.county, telepules: s.name }))}
          />
          <a
            href="/terkep"
            onClick={(e) => { e.currentTarget.href = mapHref({}); }}
            className="mt-2.5 inline-flex items-center gap-1 text-[15px] font-semibold text-[#5C8480] hover:underline"
          >
            Teljes térkép megnyitása <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      )}
    </div>
  );
}
