import { Suspense } from "react";
import { Loader2, Map as MapIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ProvidersMap } from "@/components/map/providers-map";
import { getApprovedProviders } from "@/lib/approved-providers";

/** A térkép sávjának háttere; a fejléc lekerekített alja is ebbe fut át. */
const MAP_BG = "#E1ECEA";

export const revalidate = 60;

export const metadata = {
  title: "Térképes keresés",
  description: "Esküvői szolgáltatók Magyarország térképén: keress településre vagy válassz megyét, és nézd meg, kik vállalnak ott esküvőt.",
  alternates: { canonical: "https://eskuvorekeszulok.hu/terkep" },
};

export default async function TerkepPage() {
  const { providers, categoryCounts } = await getApprovedProviders();
  /* A térképhez nem kell elérhetőség, ezért a böngészőbe sem küldjük le. */
  const publicProviders = providers.map((p) => ({ ...p, email: "", phone: "", pending_changes: null }));

  return (
    <div>
      <PageHeader icon={MapIcon} title="Térképes keresés" bottomBg={MAP_BG} description="Keress rá a településre, vagy válassz megyét a térképen, és nézd meg az ott elérhető szolgáltatókat." />
      <Suspense fallback={
        <div role="status" className="grid min-h-[60vh] place-items-center" style={{ backgroundColor: MAP_BG }}>
          <Loader2 aria-label="Betöltés…" className="h-9 w-9 animate-spin text-[#5C8480]" />
        </div>
      }>
        <ProvidersMap providers={publicProviders} categoryCounts={categoryCounts} background={MAP_BG} />
      </Suspense>
    </div>
  );
}
