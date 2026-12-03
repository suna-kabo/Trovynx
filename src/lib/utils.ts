import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatPct(value: number | null, showPlus = true): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const sign = showPlus && value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function formatPrice(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDollarVolume(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value <= 0) return "—";
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(0)}M`;
  return `$${(value / 1_000).toFixed(0)}K`;
}

export function tradingViewUrl(ticker: string, exchange?: string): string {
  const prefix = exchange && exchange !== "OTC" ? `${exchange}:` : "";
  return `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(`${prefix}${ticker}`)}`;
}
