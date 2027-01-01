"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { optimizedImageUrl } from "@/lib/image-utils";

/* Ha a keretet kitöltő vágásnál a képnek legalább ekkora része megmarad,
   kitöltjük vele a keretet; különben a teljes kép látszik. */
const MIN_VISIBLE = 0.74;

/** A profil nagy fotója, ami nem vág le arcot vagy más lényeges részt: a
    kerettől nagyon eltérő alakú kép (pl. álló fotó a széles kereten) teljes
    egészében látszik, körülötte a saját elmosott másolatával. A kerethez
    közeli alakú kép kitölti a keretet, és inkább az aljából vágunk. */
export function HeroPhoto({ src, alt, near }: { src: string; alt: string; near: boolean }) {
  const ref = useRef<HTMLImageElement>(null);
  const [fit, setFit] = useState<"cover" | "contain" | null>(null);
  const [thumbFailed, setThumbFailed] = useState(false);

  useEffect(() => {
    const img = ref.current;
    if (!img) return;
    const measure = () => {
      if (!img.naturalWidth || !img.naturalHeight || !img.clientWidth || !img.clientHeight) return;
      const photo = img.naturalWidth / img.naturalHeight;
      const frame = img.clientWidth / img.clientHeight;
      setFit(Math.min(photo / frame, frame / photo) >= MIN_VISIBLE ? "cover" : "contain");
    };
    measure();
    img.addEventListener("load", measure);
    const ro = new ResizeObserver(measure);
    ro.observe(img);
    return () => { img.removeEventListener("load", measure); ro.disconnect(); };
  }, [src]);

  return (
    <span className="relative block h-full w-full overflow-hidden">
      {/* Az elmosott háttér csak a látható és a szomszédos képnél él (memória). */}
      {fit === "contain" && near && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbFailed ? src : optimizedImageUrl(src, 96)}
          alt=""
          aria-hidden
          onError={() => setThumbFailed(true)}
          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-80 blur-2xl"
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={src}
        alt={alt}
        className={cn(
          "relative h-full w-full transition-opacity duration-300",
          fit === "contain" ? "object-contain object-[50%_35%]" : "object-cover object-[50%_15%]",
          fit === null && "opacity-0",
        )}
      />
    </span>
  );
}
