import { createAdminClient } from "@/lib/supabase/admin";
import type { Provider } from "@/lib/types";

/** A jóváhagyott, aktív szolgáltatók értékelési adatokkal, és a kategóriánkénti
    darabszámok (főoldal, térképes nézet). Hiba esetén üres listát ad. A lista
    teljes egészében a böngészőbe kerül, ezért elérhetőség nincs benne. */
export async function getApprovedProviders(): Promise<{
  providers: Provider[];
  categoryCounts: Record<string, number>;
}> {
  let providers: Provider[] = [];
  const categoryCounts: Record<string, number> = {};
  try {
    const supabase = createAdminClient();
    const { data } = await supabase
      .from("providers")
      .select("*")
      .eq("approval_status", "approved")
      .or("active.is.null,active.eq.true")
      .order("created_at", { ascending: false });

    const raw = ((data as Provider[]) ?? []).map((p) => ({ ...p, email: "", phone: "", website: undefined, pending_changes: null, rejection_reason: null }));
    for (const p of raw) {
      for (const c of (p.categories as string[] | undefined) ?? []) {
        categoryCounts[c] = (categoryCounts[c] ?? 0) + 1;
      }
    }

    const ids = raw.map((p) => p.id);
    const { data: reviewRows } = ids.length > 0
      ? await supabase.from("reviews").select("provider_id, rating").in("provider_id", ids)
      : { data: [] };
    const statsMap: Record<string, { count: number; sum: number }> = {};
    for (const r of reviewRows ?? []) {
      if (!statsMap[r.provider_id]) statsMap[r.provider_id] = { count: 0, sum: 0 };
      statsMap[r.provider_id].count++;
      statsMap[r.provider_id].sum += r.rating;
    }
    providers = raw.map((p) => {
      const s = statsMap[p.id];
      return s
        ? { ...p, review_count: s.count, average_rating: Math.round((s.sum / s.count) * 10) / 10 }
        : { ...p, review_count: 0, average_rating: 0 };
    });
  } catch (e) {
    console.error("Home providers error:", e);
  }

  return { providers, categoryCounts };
}
