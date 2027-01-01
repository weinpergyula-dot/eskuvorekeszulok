"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { LoadMore } from "@/components/providers/load-more";

/* A szolgáltatólisták (főoldal, térképes keresés) közös lapozása: a rövidebb
   lista görgetéskor magától bővül, a hosszú oldalszámokkal lapozható. */

/** Ennyi szolgáltató van egy oldalon, és ennyivel bővül a lista. */
const PAGE = 10;
/** Ennél több találatnál oldalszámos lapozó váltja az automatikus bővülést. */
const PAGER_ABOVE = 100;

const pageCount = (total: number) => Math.max(1, Math.ceil(total / PAGE));

/**
 * A lista állapota. Új szűrésnél (`resetKey`) az elejéről indul; a profil-
 * linkekkel a `mutat` és az `oldal` paraméterben utazik, hogy a Vissza gomb
 * ugyanahhoz a kártyához hozhasson.
 */
export function useListPaging(resetKey: string) {
  const searchParams = useSearchParams();
  const fromUrl = (name: string, min: number) => {
    const n = Number(searchParams.get(name));
    return Number.isInteger(n) && n > min ? n : min;
  };
  const [visible, setVisible] = useState(() => fromUrl("mutat", PAGE));
  const [page, setPage] = useState(() => fromUrl("oldal", 1));
  const [prevKey, setPrevKey] = useState(resetKey);
  if (resetKey !== prevKey) {
    setPrevKey(resetKey);
    setVisible(PAGE);
    setPage(1);
  }
  return { resetKey, visible, setVisible, page, setPage };
}

type ListPaging = ReturnType<typeof useListPaging>;

/** A lista állapota a Vissza-címhez. */
export function addPagingParams(qs: URLSearchParams, { visible, page }: Pick<ListPaging, "visible" | "page">) {
  if (visible > PAGE) qs.set("mutat", String(visible));
  if (page > 1) qs.set("oldal", String(page));
}

/** A listából most látszó elemek. */
export function pagedItems<T>(list: T[], { visible, page }: ListPaging): T[] {
  if (list.length <= PAGER_ABOVE) return list.slice(0, visible);
  const current = Math.min(page, pageCount(list.length));
  return list.slice((current - 1) * PAGE, current * PAGE);
}

/** A lista alja: töltésjelzés vagy lapozó. Lapváltáskor a `topRef` elemhez görget. */
export function ListEnd({ total, paging, topRef }: { total: number; paging: ListPaging; topRef: RefObject<HTMLElement | null> }) {
  const { visible, setVisible, page, setPage, resetKey } = paging;
  /* A görgetés csak az új oldal kirajzolása után indul: a kártyák cseréje
     közben a magasság változása az iOS Safarin félbeszakítaná. */
  const scrollToTop = useRef(false);
  useEffect(() => {
    if (!scrollToTop.current) return;
    scrollToTop.current = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = requestAnimationFrame(() => {
      const el = topRef.current;
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 96, behavior: reduced ? "auto" : "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [page, topRef]);

  if (total <= PAGER_ABOVE) {
    return total > visible ? <LoadMore key={`${resetKey}-${visible}`} setVisible={setVisible} step={PAGE} /> : null;
  }

  const pages = pageCount(total);
  const current = Math.min(page, pages);
  const goTo = (n: number) => {
    scrollToTop.current = true;
    setPage(n);
  };
  const numbers: (number | "…")[] = [1];
  if (current > 3) numbers.push("…");
  for (let i = Math.max(2, current - 1); i <= Math.min(pages - 1, current + 1); i++) numbers.push(i);
  if (current < pages - 2) numbers.push("…");
  numbers.push(pages);

  const arrowCls = "p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors";
  return (
    <nav aria-label="Lapozó" className="mt-8 flex flex-wrap items-center justify-center gap-1">
      <button type="button" onClick={() => goTo(current - 1)} disabled={current === 1} className={arrowCls} aria-label="Előző oldal">
        <ChevronLeft className="h-4 w-4" />
      </button>
      {numbers.map((n, i) =>
        n === "…" ? (
          <span key={`e-${i}`} className="select-none px-2 text-gray-400">…</span>
        ) : (
          <button
            key={n}
            type="button"
            onClick={() => goTo(n)}
            aria-label={`${n}. oldal`}
            aria-current={current === n ? "page" : undefined}
            className={`h-9 min-w-[36px] cursor-pointer rounded-full border px-2 text-sm font-medium transition-colors ${current === n ? "tile-cta border-[#84AAA6] text-white" : "border-gray-200 text-gray-700 hover:bg-gray-50"}`}
          >
            {n}
          </button>
        ),
      )}
      <button type="button" onClick={() => goTo(current + 1)} disabled={current === pages} className={arrowCls} aria-label="Következő oldal">
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
