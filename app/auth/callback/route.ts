import { NextResponse } from "next/server";
import { isDemoMode } from "@/lib/config";
import { createSupabaseServer } from "@/lib/supabase/server";

function safePath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/home";
  }
  return value;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safePath(url.searchParams.get("next"));

  if (isDemoMode()) {
    return NextResponse.redirect(new URL("/home", url.origin));
  }
  if (!code) {
    return NextResponse.redirect(new URL("/?error=auth", url.origin));
  }

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/?error=auth", url.origin));
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
