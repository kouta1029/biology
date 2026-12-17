import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import {
  BioStatusHud,
  GamifyThumbnailTemplate,
  PatchNotesCard,
  ScaleAndBiomeBar,
  TierBoardScene,
} from "../kit/gamify";

/**
 * ゲーミフィケーション・UI解説キット LookDev（フレーム指定で各UIを静止画確認）
 * - frame 45  : BioStatusHud（RPGステータス＋スキル枠）
 * - frame 135 : TierBoardScene（S〜F 6段Tier表＋スポットライト）
 * - frame 225 : PatchNotesCard（▲BUFF / ▼NERF トレードオフ）
 * - frame 315 : ScaleAndBiomeBar（バイオーム＋2段階サイズ比較）
 * - frame 405 : GamifyThumbnailTemplate（A/Bテスト用 Tier/Stat サムネイル）
 */
export const GamifyLookDevComposition: React.FC = () => {
  const frame = useCurrentFrame();

  if (frame < 90) {
    return (
      <BioStatusHud
        frame={frame}
        durationInFrames={90}
        speciesName="ハダカデバネズミ"
        scientificName="Heterocephalus glaber"
        buildClass="無老化・抗ガン極振り 地下コロニー特化ビルド"
        tier="S"
        photoSrc="media/gamify_sample_bg.png"
        photoCredit="Sample Backdrop (LookDev)"
        photoPosition="75% 42%"
        stats={[
          { key: "ATK", label: "攻撃力", value: 28 },
          { key: "DEF", label: "防御力", value: 42 },
          { key: "MOB", label: "機動力", value: 35 },
          { key: "INT", label: "知能", value: 64 },
          { key: "SPC", label: "特殊能力", value: 96, highlight: true },
          { key: "SRV", label: "生存力", value: 99, highlight: true },
        ]}
        skills={[
          { type: "PASSIVE", name: "超高分子ヒアルロン酸装甲", desc: "人間の約5倍の分子量で細胞暴走を強制停止しガンを抑制。", appearFrame: 10 },
          { type: "ACTIVE", name: "植物型・果糖代謝切替", desc: "完全無酸素の地下トンネルでも18分間、脳を稼働し続ける。", appearFrame: 20 },
          { type: "ULTIMATE", name: "ゴンペルツ法則の無効化", desc: "30歳を超えても死亡率が上昇しない異例の無老化体質。", appearFrame: 30 },
        ]}
      />
    );
  }

  if (frame < 180) {
    const lf = frame - 90;
    return (
      <TierBoardScene
        frame={lf}
        title="極限生命・生存ビルド総合Tier表（サンプル）"
        evaluationRule="極限環境での生存率・寿命・繁殖継続力を総合評価"
        spotlightId="tardigrade"
        spotlightSummary="水分を捨ててTDPガラス化することで-272℃・6,000気圧・宇宙真空10日間を突破する防御特化ビルド。ただし活動時の戦闘力は最弱クラス。"
        entries={[
          { id: "tardigrade", name: "クマムシ", tier: "S", photoSrc: "media/gamify_sample_bg.png", tag: "宇宙真空10日・防御99", appearFrame: 0 },
          { id: "molerat", name: "ハダカデバネズミ", tier: "S", photoSrc: "media/gamify_sample_bg.png", tag: "無老化・抗ガン", appearFrame: 6 },
          { id: "jellyfish", name: "ベニクラゲ", tier: "A", photoSrc: "media/gamify_sample_bg.png", tag: "分化転換・若返り", appearFrame: 12 },
          { id: "woodfrog", name: "アメリカアカガエル", tier: "B", photoSrc: "media/gamify_sample_bg.png", tag: "心停止7か月・凍結蘇生", appearFrame: 18 },
          { id: "axolotl", name: "ウーパールーパー", tier: "C", photoSrc: "media/gamify_sample_bg.png", tag: "手足・心臓完全再生", appearFrame: 24 },
        ]}
      />
    );
  }

  if (frame < 270) {
    const lf = frame - 180;
    return (
      <PatchNotesCard
        frame={lf}
        versionTag="EVOLUTION PATCH v6.0"
        title="哺乳類が「完全再生と不老」を封印したバランス調整"
        subtitle="高代謝・温血化と引き換えに、進化はガン防御と高速止血を優先した"
        photoSrc="media/gamify_sample_bg.png"
        photoCredit="Sample Backdrop (LookDev)"
        changes={[
          { kind: "BUFF", stat: "ガン抑制（p53＆細胞老化）", delta: "▲ 大幅強化", detail: "分裂回数に上限を設けることで、暴走したガン細胞の増殖を強制停止。" },
          { kind: "BUFF", stat: "高速止血・瘢痕（傷跡）", delta: "▲ 感染防御", detail: "高血圧の温血動物が致命的な失血や細菌感染を防ぐため傷口を即座に封鎖。" },
          { kind: "NERF", stat: "四肢・臓器の完全再生", delta: "▼ 機能封印", detail: "再生芽の形成を止め、失われた手足や心臓を元通りに作り直す能力を喪失。" },
          { kind: "NERF", stat: "個体の無限寿命", delta: "▼ 有限化", detail: "維持コストを次世代の繁殖へ回す「使い捨て体細胞戦略」へ移行。" },
        ]}
      />
    );
  }

  if (frame < 360) {
    const lf = frame - 270;
    return (
      <ScaleAndBiomeBar
        frame={lf}
        biomeName="北極圏深海ゾーン（水深 200〜2,000m）"
        biomeCondition="水温 -1〜2℃・極貧栄養・高水圧"
        compareTitle="脊椎動物の最大推定寿命比較"
        photoSrc="media/gamify_sample_bg.png"
        photoCredit="Sample Backdrop (LookDev)"
        items={[
          { label: "人間（平均〜最大級）", value: 120, unitText: "約 120 年" },
          { label: "ホッキョククジラ", value: 211, unitText: "約 211 年" },
          { label: "ニシオンデンザメ（2016年推定）", value: 392, unitText: "約 392 年", highlight: true },
        ]}
      />
    );
  }

  return (
    <AbsoluteFill>
      <GamifyThumbnailTemplate
        variant="tier"
        heroPhotoSrc="media/gamify_sample_bg.png"
        heroObjectPosition="58% 45%"
        badgeText="地球環境メタ解説"
        line1White="なぜ"
        line1Yellow="最強ビルドは"
        line2Red="弱点だらけ？"
        tierRank="S"
        tierCaption="防御力99の代償"
      />
    </AbsoluteFill>
  );
};
