import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const configured = isSupabaseConfigured();
  let databaseReachable = false;

  if (configured) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase
        .from("roles")
        .select("code", { count: "exact", head: true });
      databaseReachable = !error;
    }
  }

  return NextResponse.json({
    service: "manvasam",
    phase: 1,
    status: "ok",
    supabaseConfigured: configured,
    databaseReachable,
  });
}
