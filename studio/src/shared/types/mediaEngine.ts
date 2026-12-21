export type AccentTone = "cyan" | "amber" | "rose" | "emerald";
export type SafeAnchor = "top-left" | "top-right" | "mid-left";
export type SfxKind = "notify" | "buff" | "debuff" | "callout" | "impact" | "none";

interface OverlayBase {
  id: string;
  startSec: number;
  /** 1.0〜4.0秒を推奨（範囲外はランタイムで安全クランプ＋警告） */
  durationSec: number;
  anchor?: SafeAnchor;
  accent?: AccentTone;
  /** UI出現フレームに自動同期するSE */
  sfx?: SfxKind;
}

/** 1) 数値・ステータスポップ（例: PHY 92 / 咬合力 1,895N） */
export interface StatPopOverlay extends OverlayBase {
  type: "stat_pop";
  label: string;       // 12文字以内
  value: string;       // 例: "1,895N", "時速 50km"
  ratio?: number;      // 0.0〜1.0（任意：ミニゲージ表示）
}

/** 2) スキル・弱点通知（例: PASSIVE: 冬眠チート / DEBUFF: 過食ノルマ） */
export interface SkillToastOverlay extends OverlayBase {
  type: "skill_toast";
  tag: "PASSIVE" | "ACTIVE" | "BUFF" | "DEBUFF";
  title: string;       // 12文字以内
}

/** 3) 部位コールアウト（細いガイド線＋単語のみ） */
export interface CalloutOverlay extends OverlayBase {
  type: "callout";
  /** 被写体の指し示す点（画面幅・高さに対する%） */
  targetX: number;
  targetY: number;
  /** ラベル配置点（右下20%・下部字幕帯を避けること） */
  labelX: number;
  labelY: number;
  label: string;       // 12文字以内
}

/** 4) アクション連動（VS簡易HPバー / ADVANTAGEバッジ） */
export interface ActionHudOverlay extends OverlayBase {
  type: "action_hud";
  variant: "hp_pair" | "badge";
  leftName?: string;
  leftHp?: number;     // 0.0〜1.0
  rightName?: string;
  rightHp?: number;    // 0.0〜1.0
  badgeText?: string;  // 12文字以内（例: "ADVANTAGE", "時速 50km"）
}

export type OverlayEvent =
  | StatPopOverlay
  | SkillToastOverlay
  | CalloutOverlay
  | ActionHudOverlay;

/** 音響4層用タイムライン定義 */
export interface NarrationCue {
  id: string;
  src: string;
  startSec: number;
  durationSec: number;
  volumeDb?: number;   // 既定: 0dB
}

export interface BgmCue {
  id: string;
  src: string;
  startSec: number;
  durationSec: number;
  volumeDb?: number;   // 既定: -16dB
  fadeInSec?: number;  // 既定: 0.8秒
  fadeOutSec?: number; // 既定: 1.0秒
  loop?: boolean;
}

export interface AmbienceCue {
  id: string;
  /** 例: "river", "snow_wind", "forest", "underwater", "plains" または相対パス */
  presetOrSrc: string;
  startSec: number;
  durationSec: number;
  /** 既定: -29dB（ガイドライン推奨: -25〜-35dB） */
  volumeDb?: number;
  crossfadeSec?: number; // 既定: 0.8秒
  loop?: boolean;
}

export interface SilenceBreak {
  startSec: number;
  /** 推奨: 0.3〜0.5秒 */
  durationSec: number;
  /** 環境音も同時に落とすか（既定: true） */
  muteAmbience?: boolean;
}

export interface TimeRange {
  startSec: number;
  endSec: number;
}

export interface ManualSfxCue {
  id: string;
  kindOrSrc: SfxKind | string;
  startSec: number;
  volumeDb?: number;   // 既定: -10dB
}

export interface AudioTimelineConfig {
  narrations: NarrationCue[];
  bgms: BgmCue[];
  ambiences: AmbienceCue[];
  silenceBreaks?: SilenceBreak[];
  /** 図解・グラフ・Tier表の区間（この間は環境音を自動減衰） */
  diagramRanges?: TimeRange[];
  manualSfx?: ManualSfxCue[];
}

/** ガイドライン制約チェック＋同時表示1要素への正規化 */
export const MIN_OVERLAY_SEC = 1.0;
export const MAX_OVERLAY_SEC = 4.0;
export const MAX_OVERLAY_CHARS = 12;

export function normalizeAndValidateOverlays(
  events: OverlayEvent[]
): { normalized: OverlayEvent[]; warnings: string[] } {
  const warnings: string[] = [];
  const sorted = [...events].sort((a, b) => a.startSec - b.startSec);
  const normalized: OverlayEvent[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const ev = { ...sorted[i] };

    // 1) 1〜4秒の尺制約
    if (ev.durationSec < MIN_OVERLAY_SEC || ev.durationSec > MAX_OVERLAY_SEC) {
      warnings.push(
        `[${ev.id}] durationSec=${ev.durationSec}s は推奨範囲(1〜4秒)外のためクランプしました`
      );
      ev.durationSec = Math.min(MAX_OVERLAY_SEC, Math.max(MIN_OVERLAY_SEC, ev.durationSec));
    }

    // 2) 12文字以内のテキスト制約
    const textsToCheck =
      ev.type === "stat_pop"
        ? [ev.label, ev.value]
        : ev.type === "skill_toast"
        ? [ev.title]
        : ev.type === "callout"
        ? [ev.label]
        : [ev.badgeText ?? "", ev.leftName ?? "", ev.rightName ?? ""];

    for (const t of textsToCheck) {
      if (t.length > MAX_OVERLAY_CHARS) {
        warnings.push(`[${ev.id}] テキスト「${t}」が${MAX_OVERLAY_CHARS}文字を超過しています`);
      }
    }

    // 3) 同時表示1要素の排他制御（前のUIと重なる場合は前のUIを0.15秒手前で打ち切る）
    const prev = normalized[normalized.length - 1];
    if (prev && prev.startSec + prev.durationSec > ev.startSec - 0.15) {
      const trimmed = Math.max(0.5, ev.startSec - 0.15 - prev.startSec);
      warnings.push(
        `[${prev.id}] と [${ev.id}] が重複したため、先行UIの尺を ${trimmed.toFixed(2)}s に自動調整しました`
      );
      prev.durationSec = trimmed;
    }

    normalized.push(ev);
  }

  return { normalized, warnings };
}

export const dbToGain = (db: number): number => Math.pow(10, db / 20);
