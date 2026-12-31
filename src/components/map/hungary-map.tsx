"use client";

import { useEffect, useRef, useState } from "react";
import { MAP_COUNTIES, MAP_HEIGHT, MAP_LAKES, MAP_RIVERS, MAP_WIDTH } from "@/lib/hungary-map";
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
  onSelectCounty,
  providersByCounty,
  counts,
  activeProviderId,
  onSelectProvider,
}: {
  county: string;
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
        <g className="pointer-events-none" aria-hidden>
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
          <div key={seat.name} className="absolute" style={at(seat.x, seat.y)}>
            <span className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#404040] sm:h-2 sm:w-2" />
            <span
              className={cn(
                "absolute left-0 -translate-x-1/2 whitespace-nowrap text-[8px] font-semibold leading-tight text-[#404040] sm:text-[12px]",
                /* Budapesten a felirat felülre kerül, hogy a buborék elférjen. */
                seat.name === "Budapest" ? "bottom-0.5 sm:bottom-1" : "top-0.5 sm:top-1",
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
            className="tile-cta absolute flex h-[18px] min-w-[18px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full px-1 text-[10px] font-bold ring-1 ring-white sm:h-8 sm:min-w-8 sm:text-[15px] sm:ring-2"
            style={at(...c.bubble)}
          >
            {counts[c.name]}
          </span>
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
    </div>
  );
}
