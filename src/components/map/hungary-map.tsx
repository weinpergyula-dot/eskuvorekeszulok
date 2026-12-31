"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { MAP_COUNTIES, MAP_HEIGHT, MAP_LAKES, MAP_RIVERS, MAP_WIDTH } from "@/lib/hungary-map";
import type { Settlement } from "@/lib/settlements";
import type { Provider } from "@/lib/types";
import { cn } from "@/lib/utils";

/* A térkép kivágata SVG-koordinátákban: x, y, szélesség, magasság. */
type View = [number, number, number, number];

const PAD = 12;
const FULL: View = [-PAD, -PAD, MAP_WIDTH + 2 * PAD, MAP_HEIGHT + 2 * PAD];
export const MAP_ASPECT = FULL[2] / FULL[3];
const ZOOM_MS = 450;

/** A megye köré illesztett kivágat, a térkép képarányával. */
function viewFor(county: string): View {
  const c = MAP_COUNTIES.find((m) => m.name === county);
  if (!c) return FULL;
  const [x, y, w, h] = c.box;
  const width = Math.max(w * 1.2, h * 1.2 * MAP_ASPECT);
  const height = width / MAP_ASPECT;
  return [x + w / 2 - width / 2, y + h / 2 - height / 2, width, height];
}

/** Megyeváltáskor a kivágat animálva áll át az újra. */
function useAnimatedView(county: string): View {
  const [view, setView] = useState<View>(() => viewFor(county));
  const current = useRef(view);
  useEffect(() => {
    const from = current.current;
    const to = viewFor(county);
    if (from.every((v, i) => v === to[i])) return;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ZOOM_MS;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = duration ? Math.min(1, Math.max(0, now - start) / duration) : 1;
      const eased = 1 - (1 - t) ** 3;
      const next = t === 1 ? to : (from.map((v, i) => v + (to[i] - v) * eased) as View);
      current.current = next;
      setView(next);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [county]);
  return view;
}

function Avatar({ provider, className }: { provider: Provider; className?: string }) {
  const src = provider.avatar_url || provider.gallery_urls?.[0];
  return (
    <span className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#84AAA6] font-heading font-bold text-white ring-2 ring-white", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        provider.full_name.charAt(0)
      )}
    </span>
  );
}

/**
 * Magyarország egyszerű térképe: megyék, megyeszékhelyek, a Duna, a
 * Tisza és a tavak. Megyénként a szolgáltatók száma látszik; a kiválasztott megyére
 * ráközelít, és ott a szolgáltatók arcképes jelölői jelennek meg.
 * A feliratok és jelölők HTML-rétegben vannak, így nagyításkor sem nőnek.
 */
export function HungaryMap({
  county,
  place,
  onSelectCounty,
  providersByCounty,
  counts,
  activeProviderId,
  onSelectProvider,
}: {
  county: string;
  /** A keresett település, jelölővel a térképen. */
  place: Settlement | null;
  onSelectCounty: (county: string) => void;
  /** Megyénként a jelölhető szolgáltatók, a helyiek elöl. */
  providersByCounty: Record<string, Provider[]>;
  counts: Record<string, number>;
  activeProviderId: string | null;
  onSelectProvider: (id: string) => void;
}) {
  const view = useAnimatedView(county);
  const selected = MAP_COUNTIES.find((c) => c.name === county);
  const at = (x: number, y: number) => ({
    left: `${((x - view[0]) / view[2]) * 100}%`,
    top: `${((y - view[1]) / view[3]) * 100}%`,
  });

  return (
    <div className="relative w-full overflow-hidden" style={{ aspectRatio: MAP_ASPECT }}>
      <svg viewBox={view.join(" ")} className="absolute inset-0 h-full w-full" role="group" aria-label="Magyarország megyéi">
        {MAP_COUNTIES.map((c) => (
          <path
            key={c.name}
            d={c.d}
            role="button"
            tabIndex={0}
            aria-pressed={county === c.name}
            aria-label={`${c.name}: ${counts[c.name] ?? 0} szolgáltató`}
            onClick={() => onSelectCounty(c.name)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              onSelectCounty(c.name);
            }}
            vectorEffect="non-scaling-stroke"
            strokeWidth={1.25}
            strokeLinejoin="round"
            className={cn(
              "cursor-pointer stroke-[#84AAA6] outline-none transition-[fill] focus-visible:fill-[#B9D2CE]",
              county === c.name ? "fill-[#D5E5E2]" : "fill-[#F0F6F5] hover:fill-[#DFECEA]",
            )}
          >
            <title>{c.name}</title>
          </path>
        ))}
        {/* Mobilon csak a megyék látszanak, folyók és tavak nélkül. */}
        <g className="pointer-events-none hidden lg:block" aria-hidden>
          {MAP_RIVERS.map((r) => (
            <path
              key={r.name}
              d={r.d}
              fill="none"
              stroke="#8DBBDD"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {MAP_LAKES.map((l) => <path key={l.name} d={l.d} fill="#8DBBDD" />)}
        </g>
      </svg>

      {/* Megyenevek (csak desktopon, halványan), megyeszékhelyek, darabszámok */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {MAP_COUNTIES.map(({ name, label }) => label && (
          <span
            key={name}
            className={cn(
              "absolute hidden -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center text-[12px] font-semibold uppercase leading-[1.2] tracking-[0.06em] lg:block",
              county === name ? "text-[#4A726E]" : "text-[#6B8E8A]",
            )}
            style={at(label.x, label.y)}
          >
            {label.lines.map((line) => <span key={line} className="block">{line}</span>)}
          </span>
        ))}
        {MAP_COUNTIES.map(({ seat }) => seat && (
          <div key={seat.name} className="absolute hidden lg:block" style={at(seat.x, seat.y)}>
            <span className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#404040]" />
            <span
              className={cn(
                "absolute left-0 -translate-x-1/2 whitespace-nowrap text-[12px] font-semibold leading-tight text-[#404040]",
                /* Budapesten a felirat felülre kerül, hogy a buborék elférjen. */
                seat.name === "Budapest" ? "bottom-1" : "top-1",
              )}
              style={{ textShadow: "0 0 2px #fff, 0 0 2px #fff, 0 0 3px #fff" }}
            >
              {seat.name}
            </span>
          </div>
        ))}

        {/* Teljes nézetben megyénként csak a szolgáltatók száma látszik */}
        {!selected && MAP_COUNTIES.map((c) => (counts[c.name] ?? 0) > 0 && (
          <span
            key={c.name}
            className="tile-cta absolute hidden h-8 min-w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full px-1 text-[15px] font-bold ring-2 ring-white lg:flex"
            style={at(...c.bubble)}
          >
            {counts[c.name]}
          </span>
        ))}

        {/* Mobilon: megyenév és alatta a szolgáltatók száma. A kiválasztott
            megye nevét a lista címe mutatja, ott a jelölőké a hely. */}
        {MAP_COUNTIES.map(({ name, compact }) => name !== county && (
          <div
            key={name}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-px whitespace-nowrap text-center text-[8px] font-semibold leading-[1.1] text-[#2D5854] sm:text-[12px] lg:hidden"
            style={at(compact.x, compact.y)}
          >
            {compact.lines.map((line) => <span key={line}>{line}</span>)}
            {!selected && (
              <span className="tile-cta flex h-[15px] min-w-[15px] items-center justify-center rounded-full px-1 text-[9px] font-bold sm:h-6 sm:min-w-6 sm:text-[13px]">
                {counts[name] ?? 0}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* A kiválasztott megye szolgáltatói */}
      {selected && (providersByCounty[selected.name] ?? []).slice(0, selected.spots.length).map((p, i) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onSelectProvider(p.id)}
          aria-label={p.full_name}
          aria-pressed={activeProviderId === p.id}
          title={p.full_name}
          className={cn(
            "absolute -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_6px_14px_-4px_rgba(20,45,42,0.6)] transition-transform hover:z-10 hover:scale-110",
            activeProviderId === p.id && "z-10 scale-125 ring-2 ring-[#B8925A]",
          )}
          style={at(...selected.spots[i])}
        >
          <Avatar provider={p} className="h-[26px] w-[26px] text-xs sm:h-11 sm:w-11 sm:text-base" />
        </button>
      ))}

      {/* A keresett település */}
      {place && selected && (
        <div className="pointer-events-none absolute z-20" style={at(place.x, place.y)}>
          <MapPin className="absolute h-8 w-8 -translate-x-1/2 -translate-y-full fill-[#B8925A] text-white drop-shadow" strokeWidth={1.5} />
          <span className="absolute left-0 top-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#B8925A] px-2 py-0.5 text-[12px] font-bold leading-tight text-white shadow">
            {place.name}
          </span>
        </div>
      )}
    </div>
  );
}
