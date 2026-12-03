import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Next.js 16 : le fichier `middleware` s'appelle `proxy`.
// Rafraîchit la session Supabase et ferme l'accès aux espaces privés.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const prive = pathname.startsWith("/espace") || pathname.startsWith("/admin");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const versConnexion = () => {
    const cible = request.nextUrl.clone();
    cible.pathname = "/connexion";
    cible.search = "";
    cible.searchParams.set("suite", pathname);
    return NextResponse.redirect(cible);
  };

  if (!url || !key) return prive ? versConnexion() : NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (prive && !user) return versConnexion();
  return response;
}

export const config = {
  matcher: ["/espace/:path*", "/admin/:path*", "/connexion", "/auth/:path*", "/reinitialiser"],
};
