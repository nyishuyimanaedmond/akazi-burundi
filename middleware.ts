import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://jlhtppgjcobbpxtzyyl.supabase.co";
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable__xwG1qR1NnvIkhfWmvlxhQ_6Af8I7_j";

const ADMIN_EMAIL = "nyishuyimanaedmond3@gmail.com";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isAdmin =
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  // Reka /dashboard/admin ifunguke buri gihe kugira ngo ikwereke ifishi yo kwinjira niba utarinjira
  if (pathname.startsWith("/dashboard/admin")) {
    return response;
  }

  if (!user && pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/connexion", request.url));
  }

  if (user && (pathname === "/connexion" || pathname === "/inscription")) {
    if (isAdmin) {
      return NextResponse.redirect(new URL("/dashboard/admin", request.url));
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    const dest =
      profile?.role === "recruteur"
        ? "/dashboard/recruteur"
        : "/dashboard/candidat";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  if (user && pathname.startsWith("/dashboard")) {
    if (isAdmin) {
      return response;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (
      pathname.startsWith("/dashboard/recruteur") &&
      profile?.role !== "recruteur"
    ) {
      return NextResponse.redirect(
        new URL("/dashboard/candidat", request.url)
      );
    }

    if (
      pathname.startsWith("/dashboard/candidat") &&
      profile?.role !== "candidat"
    ) {
      return NextResponse.redirect(
        new URL("/dashboard/recruteur", request.url)
      );
    }
  }

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/connexion", "/inscription"],
};