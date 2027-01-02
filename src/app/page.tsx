import { Suspense } from "react";
import { HeroCarousel } from "@/components/home/hero-carousel";
import { MobileHeroBanner } from "@/components/home/mobile-hero-banner";
import { ProvidersContent } from "@/components/providers/providers-content";
import { CategoryQuickTiles } from "@/components/home/category-quick-tiles";
import { ProvidersSectionTitle } from "@/components/home/providers-section-title";
import { SettlementPanel } from "@/components/home/settlement-panel";
import { VisitTracker } from "@/components/home/visit-tracker";
import { IntroVideo } from "@/components/intro-video";
import { HomeLoader } from "@/components/home/home-loader";
import { getApprovedProviders } from "@/lib/approved-providers";

export const revalidate = 60;

export default async function HomePage() {
  const { providers, categoryCounts } = await getApprovedProviders();

  return (
    <>
      {/* Látogatás rögzítése (napi/heti egyedi IP statisztika az adminban) */}
      <VisitTracker path="/" />
      {/* Mobilon a banner videójáig töltőképernyő takarja az oldalt */}
      <HomeLoader />

      {/* Banner: mobilon teljes képes fotós diák, desktopon a köszöntő,
          meghívós, fotós és cukrász diák */}
      <div className="md:hidden">
        <MobileHeroBanner />
      </div>
      <div className="hidden md:block">
        <HeroCarousel />
      </div>

      {/* Kategóriaválasztó – a banner lekerekített alja alá bújva. A görgetési
          ráhagyás úgy van beállítva, hogy a banner Megnézem gombjára a banner
          alja a fejléc mögé kerüljön, mobilon pedig a „Válassz kategóriát!”
          cím fölött és alatt egyforma (24px) hely maradjon. */}
      <div id="kategoriak" className="teal-shift-bg-deep w-full relative -mt-6 scroll-mt-[41px] md:scroll-mt-9">
        <div className="max-w-7xl mx-auto px-5 pb-8 pt-12 sm:px-6 sm:pb-10 sm:pt-14 lg:px-8">
          <h2 className="text-center text-xl md:text-2xl font-bold text-white">
            Válassz kategóriát!
          </h2>
          <CategoryQuickTiles categoryCounts={categoryCounts} />
        </div>
        {/* Lefelé kerekedő átmenet a fehér tartalomba */}
        <div className="h-6 rounded-t-3xl bg-white" aria-hidden />
      </div>

      {/* Településkereső – a listán kívül, hogy a #szolgaltatok horgony
          közvetlenül a listához vigyen. */}
      <div className="bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-1 sm:px-6 lg:px-8 lg:py-4">
          <SettlementPanel />
          <IntroVideo video="paroknak" className="mt-4 lg:mx-auto lg:max-w-2xl" />
        </div>
      </div>

      {/* Teljes szolgáltatói lista */}
      {/* A horgonyra görgetéskor (kategória-csempe, Vissza a listához) a
          cím fölött csak ~16px látszik (a szekció pt-6-ja 24px). Mobilon
          lefelé görgetéskor a fejléc 2.75rem-re húzódik össze, desktopon
          4rem marad. */}
      <section id="szolgaltatok" className="bg-white scroll-mt-9 md:scroll-mt-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10 sm:pb-16">
          <ProvidersSectionTitle />
          <Suspense>
            <ProvidersContent providers={providers} categoryCounts={categoryCounts} hideCategoryPills />
          </Suspense>
        </div>
      </section>

    </>
  );
}
