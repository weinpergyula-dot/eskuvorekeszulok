"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Play, X } from "lucide-react";
import { trackVisit } from "@/lib/track-visit";

const VIDEOS = {
  paroknak: {
    role: "Látogató vagyok",
    title: "Esküvőre készülsz?",
    text: "Nézd meg, hogyan találsz szolgáltatót az esküvődre.",
    length: "1:12",
  },
  szolgaltatoknak: {
    role: "Szolgáltató vagyok",
    title: "Szolgáltató vagy?",
    text: "Nézd meg, hogyan találnak rád a párok.",
    length: "0:53",
  },
} as const;

type VideoKey = keyof typeof VIDEOS;

const CARD =
  "group flex w-full cursor-pointer items-center gap-4 rounded-[24px] border border-[#84AAA6]/30 bg-white p-2.5 pr-4 text-left transition-colors hover:bg-[#F0F6F5]";

function Thumb({ src, className }: { src: string; className: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-2xl ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#5C8480] text-white shadow-lg transition-transform group-hover:scale-110 lg:h-12 lg:w-12">
          <Play className="ml-0.5 h-5 w-5 fill-current" strokeWidth={1.5} />
        </span>
      </span>
    </span>
  );
}

/** Bemutató videó kártyája. Kattintásra teljes képernyős lejátszó nyílik:
    mobilon az álló (telefonos), 768px-től a fekvő (böngészős) változattal.
    A videó csak ekkor kezd töltődni. */
export function IntroVideo({ video, className = "" }: { video: VideoKey; className?: string }) {
  const v = VIDEOS[video];
  const [open, setOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    openerRef.current?.focus();
  }, []);

  return (
    <>
      <button ref={openerRef} type="button" onClick={() => setOpen(true)} className={`${CARD} lg:gap-5 lg:pr-6 ${className}`}>
        <Thumb src={`/video/${video}-desktop.webp`} className="aspect-video w-[7.5rem] lg:w-44" />
        <span className="min-w-0">
          <span className="block text-[17px] font-bold leading-snug text-gray-900 lg:text-lg">{v.title}</span>
          <span className="mt-0.5 block text-[15px] leading-snug text-gray-600 lg:text-base">{v.text}</span>
          <span className="mt-1 block text-sm text-[#4A726E]">Videó · {v.length}</span>
        </span>
      </button>
      {open && <Player video={video} onClose={close} />}
    </>
  );
}

/** Főoldal: 768px-től a két videó egymás mellett, mobilon egyetlen kártya,
    amely előbb megkérdezi, melyik nézőpont érdekli a látogatót. */
export function HomeIntroVideos({ className = "" }: { className?: string }) {
  const [step, setStep] = useState<"choose" | VideoKey | null>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setStep(null);
    openerRef.current?.focus();
  }, []);

  return (
    <div className={className}>
      <div className="hidden gap-4 md:grid md:grid-cols-2 lg:gap-6">
        <IntroVideo video="paroknak" />
        <IntroVideo video="szolgaltatoknak" />
      </div>
      <button ref={openerRef} type="button" onClick={() => setStep("choose")} className={`${CARD} md:hidden`}>
        <Thumb src="/hero-m/eskuvo-video.webp" className="h-[5.25rem] w-[5.25rem]" />
        <span className="min-w-0">
          <span className="block text-[17px] font-bold leading-snug text-gray-900">Így működik az oldal</span>
          <span className="mt-0.5 block text-[15px] leading-snug text-gray-600">
            Rövid videó látogatóknak és szolgáltatóknak
          </span>
        </span>
      </button>
      {step === "choose" && <Chooser onSelect={setStep} onClose={close} />}
      {step && step !== "choose" && <Player video={step} onClose={close} />}
    </div>
  );
}

/** Nyitott ablak alatt az oldal nem görög, Escape bezárja, a fókusz a
    bezáró gombra kerül. */
function useModal(onClose: () => void) {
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
  return closeRef;
}

function Chooser({ onSelect, onClose }: { onSelect: (v: VideoKey) => void; onClose: () => void }) {
  const closeRef = useModal(onClose);
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Melyik videót nézed meg?"
      className="fixed inset-0 z-[9999] grid place-items-center bg-black/50 px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-[28px] bg-white p-4 shadow-xl">
        <div className="flex items-center justify-between gap-3 pl-1">
          <p className="text-[19px] font-bold text-gray-900">Melyik videót nézed meg?</p>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Bezárás"
            className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full text-gray-500 hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-3 grid gap-3">
          {(Object.keys(VIDEOS) as VideoKey[]).map((key) => (
            <button key={key} type="button" onClick={() => onSelect(key)} className={CARD}>
              <Thumb src={key === "paroknak" ? "/hero-m/eskuvo-video.webp" : "/hero-m/fotos.webp"} className="h-20 w-20" />
              <span className="min-w-0">
                <span className="block text-[17px] font-bold leading-snug text-gray-900">{VIDEOS[key].role}</span>
                <span className="mt-0.5 block text-[15px] leading-snug text-gray-600">{VIDEOS[key].text}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Player({ video, onClose }: { video: VideoKey; onClose: () => void }) {
  const closeRef = useModal(onClose);
  const [variant] = useState(() => (window.matchMedia("(min-width: 768px)").matches ? "desktop" : "mobil"));
  const src = `/video/${video}-${variant}`;

  /* Megtekintés az admin látogatottsághoz; a ref a StrictMode dupla
     mountja ellen véd. */
  const tracked = useRef(false);
  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;
    trackVisit(`/video/${video}`);
  }, [video]);

  /* A háttérzene ne szóljon bele a videóba. */
  useEffect(() => {
    document.querySelectorAll("audio").forEach((a) => a.pause());
  }, []);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={VIDEOS[video].title}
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
          variant === "mobil" ? "aspect-[9/16]" : "aspect-video"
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
