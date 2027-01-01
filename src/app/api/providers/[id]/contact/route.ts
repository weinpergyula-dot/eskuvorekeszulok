import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { logError } from "@/lib/log-error";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };

/** Egy jóváhagyott szolgáltató elérhetőségei – csak bejelentkezett látogatónak. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });

  const { data, error } = await createAdminClient()
    .from("providers")
    .select("phone, email, website")
    .eq("id", id)
    .eq("approval_status", "approved")
    .or("active.is.null,active.eq.true")
    .maybeSingle();
  if (error) {
    await logError("api/providers contact GET", error.message, { providerId: id });
    return NextResponse.json({ error: "Nem sikerült betölteni." }, { status: 500, headers: NO_STORE });
  }
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404, headers: NO_STORE });
  return NextResponse.json(
    { phone: data.phone || null, email: data.email || null, website: data.website || null },
    { headers: NO_STORE },
  );
}
