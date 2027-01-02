"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Play, X } from "lucide-react";

const VIDEOS = {
  paroknak: {
    title: "Így működik az oldal",
    text: "Nézd meg, hogyan találsz szolgáltatót az esküvődre.",
    length: "1:12",
  },
  szolgaltatoknak: {
    title: "Szolgáltató vagy?",
    text: "Nézd meg, hogyan találnak rád a párok.",
    length: "0:53",
  },
} as const;

/** Bemutató videó kártyája. Kattintásra teljes képernyős lejátszó nyílik:
    mobilon az álló (telefonos), 768px-től a fekvő (böngészős) változattal.
    A videó csak ekkor kezd töltődni. */
export function IntroVideo({ video, className = "" }: { video: keyof typeof VIDEOS; className?: string }) {
  const v = VIDEOS[video];
  const [variant, setVariant] = useState<"mobil" | "desktop" | null>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  const open = () => {
    /* A háttérzene ne szóljon bele a videóba. */
    document.querySelectorAll("audio").forEach((a) => a.pause());
    setVariant(window.matchMedia("(min-width: 768px)").matches ? "desktop" : "mobil");
  };
  const close = useCallback(() => {
    setVariant(null);
    openerRef.current?.focus();
  }, []);

  return (
    <>
      <button
        ref={openerRef}
        type="button"
        onClick={open}
        className={`group flex w-full cursor-pointer items-center gap-4 rounded-[24px] border border-[#84AAA6]/30 bg-white p-2.5 pr-4 text-left transition-colors hover:bg-[#F0F6F5] sm:gap-5 sm:pr-6 ${className}`}
      >
        <span className="relative block aspect-video w-[7.5rem] shrink-0 overflow-hidden rounded-2xl sm:w-44">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/video/${video}-desktop.webp`} alt="" loading="lazy" className="h-full w-full object-cover" />
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#5C8480] text-white shadow-lg transition-transform group-hover:scale-110 sm:h-12 sm:w-12">
              <Play className="ml-0.5 h-5 w-5 fill-current" strokeWidth={1.5} />
            </span>
          </span>
        </span>
        <span className="min-w-0">
          <span className="block text-[17px] font-bold leading-snug text-gray-900 sm:text-lg">{v.title}</span>
          <span className="mt-0.5 block text-[15px] leading-snug text-gray-600 sm:text-base">{v.text}</span>
          <span className="mt-1 block text-sm text-[#4A726E]">Videó · {v.length}</span>
        </span>
      </button>
      {variant && <Player src={`/video/${video}-${variant}`} title={v.title} onClose={close} />}
    </>
  );
}

function Player({ src, title, onClose }: { src: string; title: string; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[9999] grid place-items-center bg-[#15201F]/90 p-3 md:p-10"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <video
        src={`${src}.mp4`}
        poster={`${src}.webp`}
        controls
        autoPlay
        playsInline
        className={`max-h-[calc(100dvh-1.5rem)] w-auto max-w-full rounded-2xl bg-[#E6EFED] md:max-h-[calc(100dvh-5rem)] ${
          src.endsWith("-mobil") ? "aspect-[9/16]" : "aspect-video"
        }`}
      />
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Videó bezárása"
        className="absolute right-4 top-4 grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-[#15201F]/70 text-white transition-colors hover:bg-[#15201F]"
      >
        <X className="h-6 w-6" />
      </button>
    </div>,
    document.body,
  );
}
