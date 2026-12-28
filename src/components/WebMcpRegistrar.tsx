"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getDocumentModelContext } from "@/lib/webmcp-context";

// Registers WebMCP tools in browsers that expose document.modelContext.
// Humans keep the existing UI. Aborting this effect unregisters the tools.
export function WebMcpRegistrar() {
  const router = useRouter();

  useEffect(() => {
    // Most browsers have no WebMCP, so they never download the tool catalog.
    if (!getDocumentModelContext()) return;

    const controller = new AbortController();

    function navigate(href: string) {
      // `/` is a hashed static HTML rewrite, not a hydrated Next route.
      if (href === "/") {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full load keeps the static homepage intact
        window.location.assign("/");
        return;
      }

      router.push(href);
    }

    void import("@/lib/webmcp")
      .then(({ registerPortfolioTools }) => {
        if (controller.signal.aborted) return;
        return registerPortfolioTools({ navigate, signal: controller.signal });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) console.error("WebMCP registration failed", error);
      });

    return () => controller.abort();
  }, [router]);

  return null;
}
