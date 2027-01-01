import { MAP_COUNTIES, MAP_HEIGHT, MAP_LAKES, MAP_RIVERS, MAP_WIDTH } from "@/lib/hungary-map";
import { cn } from "@/lib/utils";

/* Kis margó, hogy a szélső vonalak ne vágódjanak le. */
const PAD = 12;
const WIDTH = MAP_WIDTH + 2 * PAD;
const HEIGHT = MAP_HEIGHT + 2 * PAD;
export const MAP_ASPECT = WIDTH / HEIGHT;

const at = (x: number, y: number) => ({
  left: `${((x + PAD) / WIDTH) * 100}%`,
  top: `${((y + PAD) / HEIGHT) * 100}%`,
});

/**
 * Magyarország egyszerű térképe a megyékkel; desktopon a megyeszékhelyek, a Duna, a Tisza és a
 * tavak is látszanak. A kiválasztott megye sötétebb.
 * A feliratok HTML-rétegben vannak, így a méretük nem függ a térképétől.
 */
export function HungaryMap({
  county,
  onSelectCounty,
}: {
  /** A kiválasztott megye neve, vagy üres. */
  county: string;
  onSelectCounty: (county: string) => void;
}) {
  return (
    <div className="relative w-full" style={{ aspectRatio: MAP_ASPECT }}>
      <svg viewBox={`${-PAD} ${-PAD} ${WIDTH} ${HEIGHT}`} className="absolute inset-0 h-full w-full" role="group" aria-label="Magyarország megyéi">
        {MAP_COUNTIES.map((c) => (
          <path
            key={c.name}
            d={c.d}
            role="button"
            tabIndex={0}
            aria-pressed={county === c.name}
            aria-label={c.name}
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
              "cursor-pointer stroke-[#84AAA6] outline-none transition-[fill] duration-300 focus-visible:stroke-[#2D5854]",
              county === c.name ? "fill-[#9DBFBA]" : "fill-white hover:fill-[#EDF4F3] focus-visible:fill-[#EDF4F3]",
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

      {/* Megyenevek (csak desktopon, halványan), megyeszékhelyek */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {MAP_COUNTIES.map(({ name, label }) => label && (
          <span
            key={name}
            className={cn(
              "absolute hidden -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center text-[12px] font-semibold uppercase leading-[1.2] tracking-[0.06em] lg:block",
              county === name ? "text-[#234642]" : "text-[#6B8E8A]",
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
                /* Budapesten a felirat a pont fölé kerül. */
                seat.name === "Budapest" ? "bottom-1" : "top-1",
              )}
              style={{ textShadow: "0 0 2px #fff, 0 0 2px #fff, 0 0 3px #fff" }}
            >
              {seat.name}
            </span>
          </div>
        ))}

        {/* Mobilon csak a megyenevek */}
        {MAP_COUNTIES.map(({ name, compact }) => (
          <div
            key={name}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-px whitespace-nowrap text-center text-[8px] font-semibold leading-[1.1] text-[#2D5854] sm:text-[12px] lg:hidden"
            style={at(compact.x, compact.y)}
          >
            {compact.lines.map((line) => <span key={line}>{line}</span>)}
          </div>
        ))}
      </div>
    </div>
  );
}
