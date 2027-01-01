import { ArrowRight, MailOpen, Sparkles, Timer, CalendarHeart, MessageSquareHeart } from "lucide-react";

/**
 * A Meghívók kategória élén álló saját ajánlatunk – prémium, világos–arany
 * kártya, ugyanakkora és ugyanolyan felépítésű, mint a szolgáltatói kártyák
 * (ProviderTile): felül üveg címke, középen a három csomag mintája
 * legyezőszerűen, alul cím, ár, jellemzők és a Megnézem gomb. Listanézetben
 * a ProviderRow sorához igazodik. A digitális meghívók oldalára visz.
 */

const GOLD = "#8F6A1A";

const FEATURES = [
  { Icon: Timer, label: "Visszaszámláló" },
  { Icon: CalendarHeart, label: "Program" },
  { Icon: MessageSquareHeart, label: "Online visszajelzés" },
];

export function MeghivoPromoCard({ listView = false }: { listView?: boolean }) {
  if (listView) {
    return (
      <a
        href="/meghivo"
        className="group relative flex min-h-[196px] overflow-hidden rounded-[22px] ring-1 ring-[#C9A24B]/60 shadow-[0_20px_44px_-26px_rgba(140,100,20,0.6)] lg:min-h-[232px] lg:rounded-[24px]"
        style={{ background: "linear-gradient(140deg, #FFFCF4 0%, #F9EDCD 55%, #EFD796 100%)" }}
      >
        <span className="relative w-[37%] shrink-0 overflow-hidden bg-white lg:w-[42%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/meghivo/slide-gold.webp" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-center" />
        </span>
        <div className="relative flex min-w-0 flex-1 flex-col pb-3 pl-4 pr-3.5 pt-4 lg:pb-4 lg:pl-7 lg:pr-5 lg:pt-6">
          <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.1em] lg:text-[11px] lg:tracking-[0.16em]" style={{ color: GOLD }}>
            <Sparkles className="h-3 w-3" /> Saját szolgáltatás
          </p>
          <h3 className="mt-1 font-heading text-[19px] font-bold leading-[1.2] text-[#3E3018] line-clamp-2 lg:mt-1.5 lg:text-[25px]">
            Digitális esküvői meghívó
          </h3>
          <p className="mt-1.5 text-[13.5px] leading-[1.45] text-[#6B5836] lg:mt-2 lg:text-[14.5px]">
            3 csomag közül választhattok.
          </p>
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#C9A24B]/35 pt-2.5 lg:pt-3.5">
            <p className="text-[12.5px] text-[#6B5836] lg:text-[14px]">
              már <span className="font-semibold text-[#3E3018]">14&nbsp;900&nbsp;Ft</span>-tól
            </p>
            <span className="tile-cta-gold inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-full text-[13.5px] font-semibold lg:h-9 lg:w-auto lg:pl-4 lg:pr-3">
              <span className="hidden lg:inline">Megnézem</span>
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </a>
    );
  }

  return (
    <article className="flex flex-col">
      <a
        href="/meghivo"
        className="group relative block overflow-hidden rounded-[30px] aspect-[4/4.4] sm:aspect-[4/4] ring-1 ring-[#C9A24B]/60 shadow-[0_30px_50px_-28px_rgba(140,100,20,0.6)]"
        style={{ background: "radial-gradient(120% 80% at 50% 38%, #FFFDF7 0%, #F9EED2 55%, #EBD08C 100%)" }}
      >
        {/* Arany fények a háttérben */}
        <span aria-hidden className="pointer-events-none absolute left-1/2 top-[38%] h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E2BE64]/40 blur-3xl transform-gpu" />
        <span aria-hidden className="pointer-events-none absolute -left-16 -bottom-16 h-40 w-40 rounded-full bg-white/60 blur-3xl transform-gpu" />
        {/* Vékony belső arany keret */}
        <span aria-hidden className="pointer-events-none absolute inset-2 rounded-[24px] ring-1 ring-[#C9A24B]/35" />

        {/* Felső sor: címke */}
        <div className="absolute inset-x-3.5 top-3.5 z-20 flex items-start justify-between">
          {/* Homályosítás (backdrop-filter) nélkül: a mögötte lévő megdöntött
              telefonok mellett az iOS Safari villogva rajzolná újra. */}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[13px] font-semibold text-[#3E3018] ring-1 ring-[#C9A24B]/40">
            <Sparkles className="h-4 w-4" style={{ color: "#B5862A" }} />
            Saját szolgáltatás
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[#8F6A1A] ring-1 ring-[#C9A24B]/40">
            <MailOpen className="h-4 w-4" />
          </span>
        </div>

        {/* A három csomag mintája legyezőszerűen */}
        <div aria-hidden className="absolute inset-x-0 top-[12%] bottom-[47%] flex items-center justify-center">
          <MiniPhone
            src="/meghivo/slide-basic.webp"
            label="Basic"
            className="z-0 -mr-7 translate-y-3 -rotate-[10deg] group-hover:-translate-x-2 group-hover:-rotate-[13deg]"
          />
          <MiniPhone
            src="/meghivo/slide-gold.webp"
            label="Gold"
            className="z-10 -translate-y-1 scale-110 group-hover:-translate-y-3"
          />
          <MiniPhone
            src="/meghivo/slide-silver.webp"
            label="Silver"
            className="z-0 -ml-7 translate-y-3 rotate-[10deg] group-hover:translate-x-2 group-hover:rotate-[13deg]"
          />
        </div>

        {/* Alsó sáv: cím, ár, jellemzők, gomb – a szolgáltatói kártyák mintájára */}
        <div className="absolute inset-x-0 bottom-0 z-20 p-4 text-[#3E3018]">
          <div className="pointer-events-none absolute inset-0 -top-10 bg-gradient-to-t from-[#FBF2DB] via-[#FBF2DB]/90 to-transparent" />
          <div className="relative">
            <p className="text-[11px] uppercase tracking-[0.16em]" style={{ color: GOLD }}>
              Digitális meghívó · 3 csomag
            </p>
            <h3 className="mt-0.5 font-heading text-[22px] font-bold leading-tight">Digitális esküvői meghívó</h3>
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-[#5F4D2C]">
              {FEATURES.map(({ Icon, label }) => (
                <span key={label} className="inline-flex items-center gap-1">
                  <Icon className="h-3.5 w-3.5" style={{ color: GOLD }} />
                  {label}
                </span>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <p className="text-[13px] text-[#6B5836] leading-tight">
                már
                <span className="block font-heading text-[22px] font-bold text-[#3E3018] leading-none">14&nbsp;900&nbsp;Ft<span className="text-[15px] font-semibold text-[#5F4D2C]">-tól</span></span>
              </p>
              <span className="bg-white/85 ring-1 ring-[#C9A24B]/45 flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-4 pr-1.5 text-[14px] font-semibold">
                Megnézem
                <span className="tile-cta-gold flex h-8 w-8 items-center justify-center rounded-full">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </span>
            </div>
          </div>
        </div>
      </a>
    </article>
  );
}

/** Kicsinyített telefonkeret egy meghívó-minta képernyőképével. */
export function MiniPhone({ src, label, className = "", maxH = "max-h-[230px]" }: { src: string; label: string; className?: string; maxH?: string }) {
  return (
    <div className={`mini-phone relative flex h-full ${maxH} flex-col items-center transition-transform duration-500 ease-out ${className}`}>
      <div className="aspect-[390/844] h-full rounded-[0.95rem] bg-[#0b0b0b] p-[3px] shadow-[0_22px_34px_-14px_rgba(110,78,14,0.6)] border border-[#C9A24B]/60">
        <div className="relative h-full overflow-hidden rounded-[0.75rem] bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" loading="lazy" className="block h-full w-full object-cover object-top" />
          <span className="absolute left-1/2 top-1 h-1 w-6 -translate-x-1/2 rounded-full bg-gray-900" />
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/0 to-white/25" />
        </div>
      </div>
      <span className="absolute -bottom-2.5 rounded-full bg-white px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] ring-1 ring-[#C9A24B]/60" style={{ color: GOLD }}>
        {label}
      </span>
    </div>
  );
}
