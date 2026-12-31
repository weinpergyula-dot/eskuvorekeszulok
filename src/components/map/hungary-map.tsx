"use client";

import { useEffect, useRef, useState } from "react";
import { MAP_COUNTIES, MAP_HEIGHT, MAP_LAKES, MAP_RIVERS, MAP_WIDTH } from "@/lib/hungary-map";
import type { Provider } from "@/lib/types";
import { cn } from "@/lib/utils";

/* A térkép kivágata SVG-koordinátákban: x, y, szélesség, magasság. */
type View = [number, number, number, number];

const PAD = 12;
const FULL: View = [-PAD, -PAD, MAP_WIDTH + 2 * PAD, MAP_HEIGHT + 2 * PAD];
const ASPECT = FULL[2] / FULL[3];
const ZOOM_MS = 450;

/** A megye köré illesztett kivágat, a térkép képarányával. */
function viewFor(county: string): View {
  const c = MAP_COUNTIES.find((m) => m.name === county);
  if (!c) return FULL;
  const [x, y, w, h] = c.box;
  const width = Math.max(w * 1.2, h * 1.2 * ASPECT);
  const height = width / ASPECT;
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
 * Magyarország egyszerű térképe: megyék, megyeszékhelyek, főbb folyók és
 * tavak. Megyénként a szolgáltatók száma látszik; a kiválasztott megyére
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
    <div className="relative w-full overflow-hidden" style={{ aspectRatio: ASPECT }}>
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
          {MAP_RIVERS.map((r) => {
            const major = r.name === "Duna" || r.name === "Tisza";
            return (
              <path
                key={r.name}
                d={r.d}
                fill="none"
                stroke="#8DBBDD"
                strokeWidth={major ? 2.5 : 1.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
          {MAP_LAKES.map((l) => <path key={l.name} d={l.d} fill="#8DBBDD" />)}
        </g>
      </svg>

      {/* Megyeszékhelyek */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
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

        {/* Darabszám-buborékok; nagyobb kijelzőn egy arcképpel */}
        {!selected && MAP_COUNTIES.map((c) => {
          const count = counts[c.name] ?? 0;
          if (!count) return null;
          const faces = c.name === "Budapest" ? [] : (providersByCounty[c.name] ?? []).slice(0, 1);
          return (
            <div key={c.name} className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center" style={at(...c.bubble)}>
              {faces.map((p) => <Avatar key={p.id} provider={p} className="-mr-2 hidden h-7 w-7 text-xs xl:flex" />)}
              <span className="tile-cta relative flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold ring-1 ring-white sm:h-7 sm:min-w-7 sm:text-[13px] sm:ring-2">
                {count}
              </span>
            </div>
          );
        })}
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
