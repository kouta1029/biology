/**
 * 生態アーカイブ 共通デザインシステム (Design Tokens v2.0)
 * 放送ドキュメンタリー品質の視認性・一貫性をコードで保証する。
 */

export const TOKENS = {
  video: {
    width: 1920,
    height: 1080,
    fps: 30,
    safeMarginX: 96, // 5% safe area
    safeMarginY: 54,
  },
  colors: {
    bgDeep: "#070B12",
    bgSurface: "rgba(10, 16, 26, 0.78)",
    bgSurfaceLight: "rgba(15, 23, 36, 0.62)",
    borderSubtle: "rgba(255, 255, 255, 0.14)",
    borderAccent: "rgba(120, 210, 185, 0.65)",
    textPrimary: "#F4F7FA",
    textSecondary: "#B4C2D0",
    textMuted: "#7E90A4",
    accentBio: "#4ADE80",       // 生態・植物繊維
    accentMicrobe: "#F59E0B",   // 微生物・酵素反応
    accentTerrain: "#38BDF8",   // 地形・標高・水系
    accentAlpine: "#E2E8F0",    // 高山帯・雪線
    accentForest: "#2D6A4F",    // 森林限界
    accentWarning: "#FB7185",   // 強調・注意
  },
  typography: {
    // Phase 2以降で WOFF2 を同梱固定する際のフォールバック定義
    fontSans:
      '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif',
    fontSerif:
      '"Shippori Mincho", "Yu Mincho", "Hiragino Mincho ProN", serif',
    fontMono: '"Inter", "JetBrains Mono", "Consolas", monospace',
    titleSize: 44,
    subtitleSize: 22,
    labelSize: 20,
    captionSize: 16,
    noteSize: 14,
  },
  hud: {
    calloutStrokeWidth: 2,
    calloutDotRadius: 5,
    borderRadius: 8,
    blurPx: 10,
  },
} as const;
