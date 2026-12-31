"use client";

import { Map as MapIcon } from "lucide-react";

/**
 * A főoldal „Térképes nézet” gombja. A lista aktuális kategória- és
 * megyeszűrőjét (a ProvidersContent a címsorban tartja) átviszi a térképre.
 */
export function MapViewButton() {
  return (
    <a
      href="/terkep"
      onClick={(e) => {
        const current = new URLSearchParams(window.location.search);
        const qs = new URLSearchParams();
        for (const key of ["category", "county"]) {
          const value = current.get(key);
          if (value) qs.set(key, value);
        }
        e.currentTarget.href = `/terkep${qs.size ? `?${qs}` : ""}`;
      }}
      className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-base font-bold text-[#2D5854] shadow-lg transition-colors hover:bg-[#F0F6F5]"
    >
      <MapIcon className="h-5 w-5" strokeWidth={1.75} />
      Térképes nézet
    </a>
  );
}
