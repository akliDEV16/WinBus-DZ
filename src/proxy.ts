import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, adminPath, verifySession } from "@/lib/session";

/**
 * Garde d'entrée (avant l'affichage des pages) :
 * - /espace/* : il faut être connecté
 * - l'espace d'administration n'a AUCUNE adresse publique : il n'est accessible que
 *   par un chemin secret (variable ADMIN_PATH). L'adresse interne /console renvoie une page 404.
 * Chaque API vérifie aussi les droits de son côté (rôle + double authentification).
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const secret = adminPath();

  // Accès direct à l'adresse interne : on fait comme si elle n'existait pas
  if (pathname === "/console" || pathname.startsWith("/console/")) {
    return NextResponse.rewrite(new URL("/page-introuvable", request.url));
  }

  // Chemin secret de l'admin → pages internes /console
  if (pathname === secret || pathname.startsWith(`${secret}/`)) {
    const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
    const rest = pathname.slice(secret.length);
    const isAdmin = session?.role === "admin" && session.mfa;
    const target = isAdmin ? `/console${rest}` : "/console/connexion";
    const response = NextResponse.rewrite(new URL(target + search, request.url));
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  if (pathname.startsWith("/espace")) {
    const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
    if (!session) {
      const url = new URL("/connexion", request.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icons|fonts|sw.js|manifest.webmanifest|robots.txt|.*\\.(?:png|jpg|svg|ico|ttf|webp)$).*)"],
};
