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
 * Magyarország egyszerű térképe a megyékkel és a bennük elérhető
 * szolgáltatók számával; desktopon a megyeszékhelyek, a Duna, a Tisza és a
 * tavak is látszanak. A feliratok HTML-rétegben vannak, így a méretük nem
 * függ a térképétől.
 */
export function HungaryMap({
  onSelectCounty,
  counts,
}: {
  onSelectCounty: (county: string) => void;
  counts: Record<string, number>;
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
            className="cursor-pointer fill-[#F0F6F5] stroke-[#84AAA6] outline-none transition-[fill] hover:fill-[#DFECEA] focus-visible:fill-[#B9D2CE]"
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
            className="absolute hidden -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center text-[12px] font-semibold uppercase leading-[1.2] tracking-[0.06em] text-[#6B8E8A] lg:block"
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

        {MAP_COUNTIES.map((c) => (counts[c.name] ?? 0) > 0 && (
          <span
            key={c.name}
            className="tile-cta absolute hidden h-8 min-w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full px-1 text-[15px] font-bold ring-2 ring-white lg:flex"
            style={at(...c.bubble)}
          >
            {counts[c.name]}
          </span>
        ))}

        {/* Mobilon: megyenév és alatta a szolgáltatók száma */}
        {MAP_COUNTIES.map(({ name, compact }) => (
          <div
            key={name}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-px whitespace-nowrap text-center text-[8px] font-semibold leading-[1.1] text-[#2D5854] sm:text-[12px] lg:hidden"
            style={at(compact.x, compact.y)}
          >
            {compact.lines.map((line) => <span key={line}>{line}</span>)}
            <span className="tile-cta flex h-[15px] min-w-[15px] items-center justify-center rounded-full px-1 text-[9px] font-bold sm:h-6 sm:min-w-6 sm:text-[13px]">
              {counts[name] ?? 0}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
