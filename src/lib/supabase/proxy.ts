
import { createServerClient } from "@supabase/ssr";
import {
  NextResponse,
  type NextRequest,
} from "next/server";

export async function updateSession(
  request: NextRequest
) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );

          supabaseResponse = NextResponse.next({
            request,
          });

          cookiesToSet.forEach(
            ({ name, value, options }) =>
              supabaseResponse.cookies.set(
                name,
                value,
                options
              )
          );

          Object.entries(headers ?? {}).forEach(
            ([key, value]) =>
              supabaseResponse.headers.set(key, value)
          );
        },
      },
    }
  );

  const { data, error } =
    await supabase.auth.getClaims();

  const isAuthenticated =
    !error && !!data?.claims?.sub;

  const pathname = request.nextUrl.pathname;

  const authRoutes = ["/login", "/register"];

  const protectedRoutes = [
    "/dashboard",
  ];

  const isAuthRoute = authRoutes.includes(pathname);

  const isProtectedRoute = protectedRoutes.some(
    (route) =>
      pathname === route ||
      pathname.startsWith(`${route}/`)
  );

  function redirectTo(path: string) {
    const url = request.nextUrl.clone();

    url.pathname = path;
    url.search = "";

    const response = NextResponse.redirect(url);

    supabaseResponse.cookies.getAll().forEach(
      (cookie) => response.cookies.set(cookie)
    );

    response.headers.set(
      "Cache-Control",
      "private, no-store"
    );

    return response;
  }

  if (!isAuthenticated && isProtectedRoute) {
    return redirectTo("/login");
  }

  if (isAuthenticated && isAuthRoute) {
    return redirectTo("/dashboard");
  }

  return supabaseResponse;
}
