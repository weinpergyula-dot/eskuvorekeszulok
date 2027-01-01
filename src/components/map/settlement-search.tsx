"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { loadSettlements, searchSettlements, type Settlement } from "@/lib/settlements";
import { cn } from "@/lib/utils";

/**
 * Településkereső legördülő találatokkal (név és megye). Kis- és nagybetűtől,
 * ékezettől függetlenül keres; nyilakkal és Enterrel is kezelhető.
 */
export function SettlementSearch({
  onSelect,
  autoFocus = false,
  large = false,
  className,
}: {
  onSelect: (settlement: Settlement) => void;
  autoFocus?: boolean;
  /** Nagyobb, lekerekített mező (a főoldal desktop keresője). */
  large?: boolean;
  className?: string;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [all, setAll] = useState<Settlement[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);

  const load = () => {
    setFailed(false);
    loadSettlements().then(setAll).catch(() => setFailed(true));
  };

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const results = useMemo(() => (all ? searchSettlements(all, query) : []), [all, query]);
  const showList = open && query.trim() !== "";

  const choose = (s: Settlement) => {
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
    onSelect(s);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { setOpen(false); return; }
    if (!showList || !results.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(results[highlight]);
    }
  };

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <Search className={cn("pointer-events-none absolute top-1/2 -translate-y-1/2", large ? "left-5 h-5 w-5 text-[#5C8480]" : "left-3 h-4 w-4 text-gray-400")} />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Település keresése"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results.length ? `${listId}-${highlight}` : undefined}
        autoComplete="off"
        value={query}
        onFocus={() => { load(); setOpen(true); }}
        onChange={(e) => { setQuery(e.target.value); setHighlight(0); setOpen(true); }}
        onKeyDown={onKeyDown}
        placeholder="Írd be a települést…"
        /* 16px, hogy iOS-en fókuszáláskor ne nagyítson rá az oldal */
        className={cn(
          "w-full border bg-white text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#84AAA6]",
          large
            ? "h-14 rounded-full border-[#84AAA6]/60 pl-13 pr-6 text-[17px] placeholder:text-gray-500"
            : "rounded-xl border-gray-200 py-1.5 pl-9 pr-3 text-base placeholder:text-gray-400",
        )}
      />
      {showList && (
        <div className="absolute left-0 top-full z-40 mt-1 max-h-80 w-full min-w-56 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
          <ul id={listId} role="listbox" aria-label="Települések">
            {results.map((s, i) => (
              <li
                key={`${s.name}-${s.county}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === highlight}
                onMouseEnter={() => setHighlight(i)}
                /* A mező fókusza a kattintásig megmarad. */
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(s)}
                className={cn("flex cursor-pointer items-start gap-2 px-3 py-2", i === highlight && "bg-[#84AAA6]/10")}
              >
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#84AAA6]" />
                <span className="min-w-0">
                  <span className="block text-base leading-snug text-gray-900">{s.name}</span>
                  <span className="block text-[13px] leading-snug text-gray-500">{s.county}</span>
                </span>
              </li>
            ))}
          </ul>
          {!results.length && (
            <p className="px-3 py-2 text-[15px] text-gray-600" role="status">
              {failed ? "A településlista nem töltődött be. Próbáld újra!" : all ? "Nincs ilyen település." : "Betöltés…"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
