"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Loader2 } from "lucide-react";

/** Ennyi ideig forog a töltésjelzés, mielőtt a következő adag megjelenik. */
const LOADING_MS = 1500;

/**
 * A szolgáltatólisták alja: amikor a képernyőre ér, töltésjelzés után magától
 * behozza a következő adagot. Minden adaghoz és szűréshez új `key` kell, hogy
 * a figyelés újrainduljon.
 */
export function LoadMore({ setVisible, step }: { setVisible: Dispatch<SetStateAction<number>>; step: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setLoading(true);
      timer = setTimeout(() => setVisible((v) => v + step), LOADING_MS);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [setVisible, step]);

  return (
    <div
      ref={ref}
      role="status"
      className="mt-6 flex h-11 items-center justify-center gap-2 text-[15px] font-semibold text-[#4A726E]"
    >
      Továbbiak
      <Loader2 className={loading ? "h-5 w-5 animate-spin" : "h-5 w-5"} aria-hidden />
    </div>
  );
}
