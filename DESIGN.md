# Trovynx Design System

## Aesthetic Direction
- **Canvas**: Deep obsidian dark (`#090A0D` background, `#101218` elevated surface, `#161922` hover/interactive surface).
- **Borders**: Hairline translucent dividers (`rgba(255, 255, 255, 0.06)` resting, `rgba(255, 255, 255, 0.12)` hover/focus). Never harsh solid borders.
- **Typography**: Clean geometric sans (`Geist` / `Inter`) with tight display tracking (`-0.025em`) for headings and strict `tabular-nums` (`JetBrains Mono` / `Geist Mono`) for all prices, percentages, and dollar volume figures.
- **Semantic Market Accents**:
  - Positive / Advancing: `#22C58B` (emerald-teal, calm and legible on dark)
  - Negative / Declining: `#F05A68` (muted crimson-coral, never harsh neon red)
  - Neutral / Muted: `#7B8294`
  - Primary Focus Highlight: `#E6EAF2` text, `#5E8BFF` subtle focus ring
- **Strict Restraint**:
  - Zero secondary badges, zero status pills, zero decorative icons.
  - Zero defensive copy or disclaimers.
  - Pure human-readable labels everywhere — never expose internal slugs or technical field names.

## Motion & Interaction Rules (Emil Kowalski)
- **Instant Keyboard Actions**: `⌘K` / `/` ticker search opens and closes with **zero animation delay** (Raycast feel).
- **Custom Easing**:
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` for entering panels, row highlights, and sort transitions.
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` for theme detail slide-over panel.
- **Duration Budget**:
  - Press feedback: `:active { transform: scale(0.97) }` at `120ms`.
  - Hover / color shifts: `150ms ease`.
  - Drill-down panel: `260ms var(--ease-drawer)`.
  - Never use `transition: all` or `ease-in`.
- **Layout Stability**: Fixed column widths, `tabular-nums`, and reserved heights prevent layout shift across 1D / 1W / 1M switches and liquidity filtering.
