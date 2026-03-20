import type React from "react";

export const UI = {
  // Glassmorphism base
  glass: {
    background: 'rgba(15, 23, 42, 0.65)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
  } as React.CSSProperties,

  // Lighter glass for secondary panels
  glassLight: {
    background: 'rgba(30, 41, 59, 0.5)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: 6,
  } as React.CSSProperties,

  colors: {
    text: '#e2e8f0',
    textMuted: '#94a3b8',
    textBright: '#f8fafc',
    accent: '#60a5fa',
    success: '#4ade80',
    warning: '#fbbf24',
    danger: '#ef4444',
    spring: '#4ade80',
    summer: '#fbbf24',
    autumn: '#f97316',
    winter: '#60a5fa',
  },

  font: {
    family: "'Inter', -apple-system, system-ui, sans-serif",
    mono: "'JetBrains Mono', 'Fira Code', monospace",
    size: { xs: 10, sm: 11, md: 13, lg: 15, xl: 18, xxl: 24 },
  },
};

/** Small inline progress bar */
export function miniBar(
  value: number,
  max: number,
  color: string,
  width = 60,
  height = 4,
): React.CSSProperties {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return {
    width,
    height,
    borderRadius: height / 2,
    background: 'rgba(255,255,255,0.08)',
    position: 'relative' as const,
    overflow: 'hidden',
    display: 'inline-block',
    verticalAlign: 'middle',
    // We use a gradient trick so we don't need a child element
    backgroundImage: `linear-gradient(to right, ${color} ${pct}%, transparent ${pct}%)`,
  };
}

/** Happiness emoji helper */
export function happinessEmoji(h: number): string {
  if (h > 60) return "\u{1F60A}";  // smiling
  if (h > 40) return "\u{1F610}";  // neutral
  if (h > 20) return "\u{1F61F}";  // worried
  return "\u{1F621}";              // angry
}

/** Season config */
export const SEASON_CONFIG: Record<string, { icon: string; color: string; label: string }> = {
  spring: { icon: "\u{1F338}", color: UI.colors.spring, label: "Spring" },
  summer: { icon: "\u{2600}\u{FE0F}", color: UI.colors.summer, label: "Summer" },
  autumn: { icon: "\u{1F342}", color: UI.colors.autumn, label: "Autumn" },
  winter: { icon: "\u{2744}\u{FE0F}", color: UI.colors.winter, label: "Winter" },
};

/** Custom scrollbar CSS (inject once) */
export const scrollbarCSS = `
  .ui-scroll::-webkit-scrollbar { width: 4px; }
  .ui-scroll::-webkit-scrollbar-track { background: transparent; }
  .ui-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 2px; }
  .ui-scroll::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.25); }
`;
