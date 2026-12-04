import { NextRequest, NextResponse } from "next/server";
import themesData from "@/data/themes.json";
import snapshotFallback from "@/data/snapshot.json";
import type { MarketSnapshot, ThemeDefinition } from "@/lib/types";
import { fetchLiveSnapshot } from "@/lib/tv-fetcher";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const forceFresh = request.nextUrl.searchParams.get("fresh") === "1";

  try {
    const { snapshot } = await fetchLiveSnapshot(themesData as ThemeDefinition[]);
    return NextResponse.json(snapshot, {
      status: 200,
      headers: {
        "Cache-Control": forceFresh
          ? "no-store"
          : "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch {
    return NextResponse.json(snapshotFallback as MarketSnapshot, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  }
}
