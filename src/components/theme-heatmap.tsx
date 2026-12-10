"use client";

import { motion } from "motion/react";
import type { ThemeSummary, Timeframe } from "@/lib/types";
import { getThemeTimeframeValue } from "@/lib/market-math";
import { getThemeDisplayName, UI_COPY, type Locale } from "@/lib/i18n";
import { cn, formatPct } from "@/lib/utils";

interface ThemeHeatmapProps {
  themes: ThemeSummary[];
  timeframe: Timeframe;
  locale: Locale;
  selectedThemeId: string | null;
  onSelectTheme: (themeId: string) => void;
}

function tileSurface(value: number | null, timeframe: Timeframe): string {
  if (value === null || Math.abs(value) < 0.05) {
    return "rgba(255, 255, 255, 0.02)";
  }
  const scale = timeframe === "1D" ? 4.5 : timeframe === "1W" ? 10 : 20;
  const intensity = Math.min(Math.abs(value) / scale, 1);
  const alpha = 0.04 + intensity * 0.16;
  if (value > 0) {
    return `rgba(34, 197, 139, ${alpha.toFixed(3)})`;
  }
  return `rgba(240, 90, 104, ${alpha.toFixed(3)})`;
}

function tileBorder(value: number | null, selected: boolean): string {
  if (selected) return "rgba(104, 148, 255, 0.55)";
  if (value === null || Math.abs(value) < 0.05) return "rgba(255, 255, 255, 0.06)";
  if (value > 0) return "rgba(34, 197, 139, 0.18)";
  return "rgba(240, 90, 104, 0.18)";
}

export function ThemeHeatmap({
  themes,
  timeframe,
  locale,
  selectedThemeId,
  onSelectTheme,
}: ThemeHeatmapProps) {
  const copy = UI_COPY[locale];

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {themes.map((theme) => {
        const primaryValue = getThemeTimeframeValue(theme, timeframe);
        const isSelected = theme.id === selectedThemeId;
        const isPositive = primaryValue !== null && primaryValue > 0;
        const isNegative = primaryValue !== null && primaryValue < 0;
        const breadthWidth = theme.breadthPct !== null ? Math.max(0, Math.min(100, theme.breadthPct)) : 0;

        return (
          <motion.button
            key={theme.id}
            layout="position"
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            type="button"
            onClick={() => onSelectTheme(theme.id)}
            style={{
              backgroundColor: tileSurface(primaryValue, timeframe),
              borderColor: tileBorder(primaryValue, isSelected),
            }}
            className={cn(
              "group relative flex flex-col justify-between overflow-hidden rounded-lg border px-4 py-3.5 text-left transition-colors duration-150 hover:brightness-125 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#6894ff]"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-[14px] font-medium leading-snug tracking-[-0.01em] text-[#eef1f7]">
                {theme.weeklyRank !== null && (
                  <span className="mr-1.5 font-mono text-[11px] font-normal text-[#5b6375] tabular-nums">
                    #{theme.weeklyRank}
                  </span>
                )}
                {getThemeDisplayName(theme.id, theme.name, locale)}
              </span>
              <span
                className={cn(
                  "shrink-0 font-mono text-[15px] font-semibold tracking-[-0.02em] tabular-nums",
                  isPositive && "text-[#22c58b]",
                  isNegative && "text-[#f05a68]",
                  !isPositive && !isNegative && "text-[#8c95a8]"
                )}
              >
                {formatPct(primaryValue)}
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 font-mono text-[11px] text-[#8c95a8] tabular-nums">
              <span>
                {theme.advancingCount}/{theme.eligibleCount} {copy.upShort}
              </span>
              <div className="flex items-center gap-2.5">
                {timeframe !== "1D" && (
                  <span>
                    1D <span className="text-[#c5ccda]">{formatPct(theme.median1D)}</span>
                  </span>
                )}
                {timeframe !== "1W" && (
                  <span>
                    1W <span className="text-[#c5ccda]">{formatPct(theme.median1W)}</span>
                  </span>
                )}
                {timeframe !== "1M" && (
                  <span>
                    1M <span className="text-[#c5ccda]">{formatPct(theme.median1M)}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="mt-2.5 h-[2px] w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full transition-[width] duration-200 ease-out"
                style={{
                  width: `${breadthWidth}%`,
                  backgroundColor: isNegative ? "rgba(240, 90, 104, 0.7)" : "rgba(34, 197, 139, 0.75)",
                }}
              />
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
