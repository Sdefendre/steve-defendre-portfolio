import { NextRequest, NextResponse } from "next/server";
import {
  buildStaticHomeContentSecurityPolicy,
  getPostHogCspOrigins,
} from "@/lib/posthog-consent";

function createNonce() {
  return btoa(crypto.randomUUID());
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/static-home-internal" || /^\/static-home\.[a-f0-9]{16}\.html$/.test(pathname)) {
    return NextResponse.redirect(new URL("/", request.url), 308);
  }

  if (pathname === "/") {
    // The homepage HTML is statically generated, so its baked CSP cannot see
    // whether this request arrived over HTTP or HTTPS. Set the header here.
    const response = NextResponse.next();
    response.headers.set(
      "Content-Security-Policy",
      buildStaticHomeContentSecurityPolicy(process.env, {
        upgradeInsecureRequests: request.nextUrl.protocol === "https:",
      }),
    );
    return response;
  }

  const nonce = createNonce();
  const upgradeInsecureRequests =
    request.nextUrl.protocol === "https:" ? "upgrade-insecure-requests;" : "";
  const posthogOrigins = getPostHogCspOrigins();
  const posthogConnect =
    posthogOrigins.length > 0
      ? `connect-src 'self' ${posthogOrigins.join(" ")};`
      : "";
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${
      process.env.NODE_ENV === "development" ? "'unsafe-eval'" : ""
    };
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data: api.microlink.io;
    font-src 'self';
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    ${posthogConnect}
    ${upgradeInsecureRequests}
  `
    .replace(/\s{2,}/g, " ")
    .trim();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set("Content-Security-Policy", cspHeader);

  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
