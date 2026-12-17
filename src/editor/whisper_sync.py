"""Whisper-based Exact Narration-to-Visual Timestamp Synchronization (v3).

Includes:
- Exact keyword anchoring with Japanese kanji/kana/katakana variants
- Per-cue concise telop text for real footage/photo shots (never overlaid on SVG boards)
- Automatic 5-block ordering verification and synced YouTube SRT export
"""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple


@dataclass(frozen=True)
class SyncedVisualCue:
    kind: str  # "video", "image", "svg"
    rel_path: str  # relative to projects/herbivores/assets/
    keywords: Tuple[str, ...]  # trigger keywords spoken at cue start (empty = block start)
    label: str
    telop: str = ""  # concise key term / number shown on real footage & photos only
    accent: str = "#1E5631"  # bar color: #1E5631 (herbivore), #5B7A99 (carnivore), #E39A3B (highlight)


@dataclass(frozen=True)
class TimedSegment:
    start: float
    end: float
    text: str


SYNCED_BLOCK_CUES: Dict[str, List[SyncedVisualCue]] = {
    "01_ch01_ch02": [
        SyncedVisualCue("video", "raw_footage/M01_01_CH01.webm", (), "CH01 ゾウ実写導入", "アフリカゾウ（雄） 約6,000kg ※一例", "#1E5631"),
        SyncedVisualCue("image", "raw_footage/M01_02_CH01.jpg", ("190", "百九十", "ライオン"), "CH01 ライオン雄比較", "ライオン（雄） 約190kg ※一例", "#5B7A99"),
        SyncedVisualCue("svg", "svg/ch01/C01_01_elephant_vs_30lions.svg", ("30倍", "三十倍"), "CH01 ゾウ1頭vsライオン30頭"),
        SyncedVisualCue("image", "raw_footage/M01_04_CH01.jpg", ("食事", "口にする", "木の葉", "植物"), "CH01 ゾウ採食", "ゾウの食事：草・葉・枝・樹皮・果実", "#1E5631"),
        SyncedVisualCue("svg", "svg/ch01/C01_03_meat_to_muscle_question.svg", ("筋肉そのもの", "筋肉を作る"), "CH01 肉→筋肉？"),
        SyncedVisualCue("video", "raw_footage/M05_01_CH05.webm", ("キリン", "きりん", "背の高い", "しかも"), "CH01 キリン", "大型草食動物：キリン", "#1E5631"),
        SyncedVisualCue("image", "raw_footage/M01_06_CH01.jpg", ("サイ", "重厚"), "CH01 サイ", "大型草食動物：サイ", "#1E5631"),
        SyncedVisualCue("image", "raw_footage/M01_07_CH01.jpg", ("カバ", "かば", "草をはむ", "草を食む", "哺乳類"), "CH01 カバ", "大型草食動物：カバ", "#1E5631"),
        SyncedVisualCue("svg", "svg/steps/C01_04_step1_key1.svg", ("カギ", "鍵", "大きく二つ", "大きく2つ"), "CH01 2つのカギ①体の中の仕組み"),
        SyncedVisualCue("svg", "svg/steps/C01_04_step2_both.svg", ("もう一つ", "もう1つ", "エネルギーの限界"), "CH01 2つのカギ②エネルギーの限界"),
        SyncedVisualCue("image", "raw_footage/M02_02_CH02.jpg", ("手がかり", "身近な牛", "身近なうし", "牛です", "ウシです"), "CH02 牧草地のウシ", "最初の手がかり：ウシ", "#1E5631"),
        SyncedVisualCue("video", "raw_footage/M02_01_CH02.webm", ("反芻", "反すう", "かみ直し", "噛み直し", "口に戻"), "CH02 反芻クローズアップ", "反芻（はんすう）：口に戻してかみ直す", "#E39A3B"),
        SyncedVisualCue("svg", "svg/steps/C02_01_step1_rumen.svg", ("4つの区画", "四つの区画", "ルーメン", "第一胃", "第1胃"), "CH02 X線透視①ルーメン点灯"),
        SyncedVisualCue("svg", "svg/steps/C02_01_step2_full.svg", ("膨大な数", "細菌", "古細菌", "暮らして"), "CH02 X線透視②全体消化管"),
        SyncedVisualCue("svg", "svg/steps/C02_03_step1_intact.svg", ("セルロース", "細胞壁", "丈夫な繊維"), "CH02 セルロース①酵素で切れない"),
        SyncedVisualCue("svg", "svg/steps/C02_03_step2_broken.svg", ("ところが", "発酵", "利用する力"), "CH02 セルロース②微生物が発酵分解"),
        SyncedVisualCue("svg", "svg/steps/C02_06_step1_energy.svg", ("脂肪酸", "エネルギー源", "酢酸"), "CH02 2経路①エネルギー経路"),
        SyncedVisualCue("svg", "svg/steps/C02_06_step2_both.svg", ("エネルギーだけ", "窒素", "増やします"), "CH02 2経路②タンパク質経路"),
        SyncedVisualCue("video", "raw_footage/M02_01_CH02.webm", ("外から見える", "ゆっくり動く口", "胃の中では"), "CH02 反芻実写へ戻る", "胃の中で休まず続く微生物の加工", "#E39A3B"),
        SyncedVisualCue("svg", "svg/ch02/C02_05_scfa_and_nitrogen.svg", ("先へ流れ", "小腸で消化"), "CH02 小腸で微生物を消化"),
        SyncedVisualCue("svg", "svg/ch02/C02_08_amino_acid_chart_50_80.svg", ("アミノ酸", "50", "80", "五十", "八十"), "CH02 微生物由来50-80%"),
        SyncedVisualCue("svg", "svg/common/CMN_03_digestive_card_frame.svg", ("共同工場", "変身する"), "CH02 消化管カード①ウシ"),
    ],
    "02_ch03_head": [
        SyncedVisualCue("svg", "svg/ch03/C03_01_nitrogen_gauge.svg", (), "CH03 窒素不足ゲージ"),
        SyncedVisualCue("svg", "svg/ch03/C03_03_urea_uturn_diagram.svg", ("おしっこ", "尿素", "唾液", "ルーメン"), "CH03 尿素Uターン循環"),
        SyncedVisualCue("svg", "svg/ch03/C03_10_cobalt_triangle.svg", ("無限に", "循環", "季節"), "CH03 循環リサイクル"),
    ],
    "03_ch03_ch05a": [
        SyncedVisualCue("image", "raw_footage/M02_02_CH02.jpg", (), "CH03 変化する自然", "変化する自然への適応：窒素リサイクル", "#1E5631"),
        SyncedVisualCue("svg", "svg/steps/C03_07_step1_role.svg", ("ビタミン", "B12", "12", "血液"), "CH03 ビタミンB12①不足と役割"),
        SyncedVisualCue("svg", "svg/steps/C03_07_step2_cards.svg", ("自然界", "作れるのは", "合成する"), "CH03 ビタミンB12②草×ウシ×微生物○"),
        SyncedVisualCue("svg", "svg/ch03/C03_10_cobalt_triangle.svg", ("コバルト", "つなぐ循環"), "CH03 コバルト3角循環"),
        SyncedVisualCue("video", "raw_footage/M01_01_CH01.webm", ("ゾウはどう", "象はどう", "ゾウも植物", "象も植物", "四つの胃"), "CH04 ゾウ実写", "同じ植物食でも、ゾウはどう違う？", "#1E5631"),
        SyncedVisualCue("image", "raw_footage/M04_01_CH04.jpg", ("ウマ", "馬", "大腸や盲腸"), "CH04 ウマ採食", "ゾウ・ウマ：後ろの腸で発酵（後腸発酵）", "#E39A3B"),
        SyncedVisualCue("svg", "svg/steps/C04_01_step1_foregut.svg", ("後腸発酵", "工場の置き場所", "置き場所"), "CH04 前腸vs後腸①前腸確認"),
        SyncedVisualCue("svg", "svg/steps/C04_01_step2_both.svg", ("得意なこと", "繊維の多い", "腸の後ろ", "小腸で大量"), "CH04 前腸vs後腸②両者比較"),
        SyncedVisualCue("image", "raw_footage/M01_04_CH01.jpg", ("75", "七十五", "150"), "CH04 ゾウ実写（短カット）", "1日 約75〜150kgの植物を食べる", "#E39A3B"),
        SyncedVisualCue("svg", "svg/steps/C04_02_step1_volume.svg", ("4割", "四割", "圧倒的な量", "完璧に取り出す"), "CH04 ゾウ量の戦略①75-150kg＆消化率4割"),
        SyncedVisualCue("svg", "svg/steps/C04_02_step2_both.svg", ("維持費", "水", "エネルギー必要量", "小さな動物より"), "CH04 ゾウ量の戦略②維持費vs体格利点"),
        SyncedVisualCue("video", "raw_footage/M05_01_CH05.webm", ("キリン", "きりん"), "CH05 キリン葉食い実写", "キリン：反芻 × 木の葉を選び取る「質の戦略」", "#1E5631"),
        SyncedVisualCue("svg", "svg/steps/C05_01_step1_parts.svg", ("若い葉", "栄養価", "成熟した葉", "樹皮"), "CH05 植物部位ごとの栄養差"),
        SyncedVisualCue("svg", "svg/steps/C05_01_step2_niche.svg", ("質の工夫", "質にも工夫", "無差別に", "複数の生存戦略"), "CH05 キリン樹上vsゾウ下層"),
    ],
    "04_ch05b_ch07a": [
        SyncedVisualCue("svg", "svg/steps/C05_01_step2_niche.svg", (), "CH05 キリンとゾウ棲み分け図"),
        SyncedVisualCue("video", "raw_footage/M05_01_CH05.webm", ("食べ方そのもの", "生き残り"), "CH05 キリン実写（結び）", "食べ方そのものが生き残りに関わる", "#1E5631"),
        SyncedVisualCue("image", "raw_footage/M06_01_CH06.jpg", ("ウサギ", "うさぎ", "兎"), "CH06 ウサギ実写（導入）", "小型×後腸発酵の主役：ウサギ", "#1E5631"),
        SyncedVisualCue("svg", "svg/steps/C06_01_step1_tract.svg", ("盲腸の中", "後ろ側", "驚くべき"), "CH06 ウサギ①後ろの発酵室"),
        SyncedVisualCue("svg", "svg/steps/C06_01_step2_loop.svg", ("柔らかい", "盲腸便", "食べ直す", "もうちょう", "乾いた"), "CH06 ウサギ②盲腸便ループ出現"),
        SyncedVisualCue("image", "raw_footage/M06_01_CH06.jpg", ("人間から見る", "正常な", "異常では"), "CH06 ウサギ正常な摂取", "盲腸便の摂取は正常な栄養回収の一部", "#E39A3B"),
        SyncedVisualCue("svg", "svg/steps/C09_02_step3_rabbit.svg", ("三者", "3者", "働かせる牛", "働かせるウシ"), "CH06 前半3者まとめ（ウシ・ゾウ・ウサギ）"),
        SyncedVisualCue("svg", "svg/steps/C01_04_step2_both.svg", ("二つ目のカギ", "2つ目のカギ", "2つ目の鍵", "二つ目の鍵", "いよいよ"), "CH07 二つ目のカギ"),
        SyncedVisualCue("svg", "svg/steps/C07_01_step1_pyramid.svg", ("太陽", "10%", "10パーセント", "十パーセント", "1割"), "CH07 10%法則ピラミッド①面積比"),
        SyncedVisualCue("svg", "svg/steps/C07_01_step2_full.svg", ("草原", "絞られて", "エネルギーは少なく"), "CH07 10%法則ピラミッド②全体"),
        SyncedVisualCue("image", "raw_footage/M01_02_CH01.jpg", ("100キロ", "百キロ", "新しい肉"), "CH07 草原と肉食の限界", "上の栄養段階ほど利用できるエネルギーは減少", "#5B7A99"),
    ],
    "05_ch07b_ch09": [
        SyncedVisualCue("image", "raw_footage/M01_02_CH01.jpg", (), "CH07 ライオン狩りのリスク", "肉食動物：狩りの失敗・ケガのリスク", "#5B7A99"),
        SyncedVisualCue("video", "raw_footage/M01_01_CH01.webm", ("大きな草食動物", "動き回る獲物", "直接利用"), "CH07 ゾウの直接利用", "草食動物：逃げない植物を直接利用", "#1E5631"),
        SyncedVisualCue("svg", "svg/steps/C07_01_step2_full.svg", ("体重1キロ", "体重一キロ", "質の低い植物"), "CH07 狩りの天井vs直接利用"),
        SyncedVisualCue("image", "raw_footage/M07_03_CH07.jpg", ("ホッキョクグマ", "北極熊", "北極", "絶対に大きく"), "CH07 例外：ホッキョクグマ", "例外：ライオンを上回るホッキョクグマ雄", "#5B7A99"),
        SyncedVisualCue("image", "raw_footage/M07_04_CH07.jpg", ("恐竜",), "CH07 例外：肉食恐竜", "例外：かつて存在した巨大な肉食恐竜", "#5B7A99"),
        SyncedVisualCue("image", "raw_footage/M07_05_CH07.jpg", ("クジラ", "鯨", "くじら", "海には"), "CH07 例外：クジラ", "例外：海の巨大な肉食動物（クジラ）", "#5B7A99"),
        SyncedVisualCue("svg", "svg/ch07/C07_02_size_constraints.svg", ("骨格", "制約", "無限にあるなら", "栄養段階だけ"), "CH07 食べ物以外の4つの制約"),
        SyncedVisualCue("svg", "svg/steps/C08_01_step1_map.svg", ("常識を揺さぶる", "ラム島", "スコットランド"), "CH08 ラム島地図ズーム"),
        SyncedVisualCue("image", "raw_footage/M08_01_CH08.jpg", ("アカシカ", "赤鹿", "ヒナ", "ミズナギドリ", "骨の多い"), "CH08 ラム島アカシカ実写真", "スコットランド・ラム島のアカシカ（骨食いの観察）", "#E39A3B"),
        SyncedVisualCue("svg", "svg/steps/C08_01_step2_full.svg", ("カルシウム", "ミネラル", "観察された事実", "解釈"), "CH08 事実vs仮説（破線対比）"),
        SyncedVisualCue("image", "raw_footage/M01_07_CH01.jpg", ("カバ", "かば", "死んだ動物"), "CH08 カバ実写（導入）", "草を主に食べるカバでも死肉食いの報告あり", "#5B7A99"),
        SyncedVisualCue("svg", "svg/steps/C08_02_step1_hippo.svg", ("決めつける", "慎重に", "条件や理由"), "CH08 カバ報告の慎重な注釈"),
        SyncedVisualCue("svg", "svg/steps/C08_02_step2_spectrum.svg", ("二つの箱", "2つの箱", "別の話"), "CH08 草食と肉食のスペクトラム"),
        SyncedVisualCue("image", "raw_footage/M09_01_CH09.jpg", ("ジャイアントパンダ", "パンダ", "竹で暮らし"), "CH09 ジャイアントパンダ実写", "ジャイアントパンダ：クマの仲間なのに竹食", "#1E5631"),
        SyncedVisualCue("svg", "svg/steps/C09_01_step1_tract.svg", ("消化管", "単純な構造", "短く"), "CH09 パンダ①短い消化管"),
        SyncedVisualCue("svg", "svg/steps/C09_01_step2_digest.svg", ("2割未満", "二割未満", "割合は"), "CH09 パンダ②消化率20%未満"),
        SyncedVisualCue("svg", "svg/steps/C09_01_step3_full.svg", ("半分ほど", "タンパク質から", "研究も"), "CH09 パンダ③エネルギー48-61%"),
        SyncedVisualCue("image", "raw_footage/M09_01_CH09.jpg", ("竹林", "優秀か", "折り合い"), "CH09 折り合いをつける設計", "どちらが優秀かではない：それぞれの折り合い", "#1E5631"),
        SyncedVisualCue("svg", "svg/steps/C09_02_step1_cow.svg", ("最初の問い", "ウシは", "牛は"), "CH09 総括①ウシ"),
        SyncedVisualCue("svg", "svg/steps/C09_02_step2_elephant.svg", ("ゾウは", "象は", "大量の植物"), "CH09 総括②ゾウ"),
        SyncedVisualCue("svg", "svg/steps/C09_02_step3_rabbit.svg", ("キリンは", "ウサギは", "盲腸便"), "CH09 総括③ウサギ"),
        SyncedVisualCue("svg", "svg/steps/C09_02_step4_all4.svg", ("巨大な体", "釣り合う", "維持できる"), "CH09 総括④4方式コンプリート"),
        SyncedVisualCue("svg", "svg/ch01/C01_01_elephant_vs_30lions.svg", ("ライオンとゾウ", "ライオンと象", "道筋"), "CH09 冒頭対比の回収"),
        SyncedVisualCue("video", "raw_footage/M01_01_CH01.webm", ("次に動物", "静かな食事"), "CH09 壮大なゾウ実写", "静かな食事の裏側にある進化と微生物", "#E39A3B"),
        SyncedVisualCue("svg", "svg/ch09/C09_03_final_connection_ending.svg", ("巨大なゾウを支え", "巨大な象を支え", "つながりなのです"), "CH09 エンドカード＆クレジット"),
    ],
}

BLOCK_FINGERPRINTS: Dict[str, Tuple[str, ...]] = {
    "01_ch01_ch02": ("アフリカ", "草原", "6トン", "六トン", "190"),
    "02_ch03_head": ("細菌工場", "弱点", "窒素", "おしっこ"),
    "03_ch03_ch05a": ("変化する自然", "反芻動物", "ビタミン", "B12"),
    "04_ch05b_ch07a": ("同じ草食動物", "発酵する場所", "キリンとゾウ", "ウサギ"),
    "05_ch07b_ch09": ("肉食動物には", "狩りの問題", "獲物を探し", "ホッキョクグマ"),
}


def detect_block_identity(segments: Sequence[TimedSegment]) -> Optional[str]:
    opening = " ".join(s.text for s in segments[:6])
    best_key: Optional[str] = None
    best_score = 0
    for key, fps in BLOCK_FINGERPRINTS.items():
        score = sum(1 for fp in fps if fp in opening)
        if score > best_score:
            best_score = score
            best_key = key
    return best_key if best_score > 0 else None


def align_cues_to_segments(
    cues: Sequence[SyncedVisualCue],
    segments: Sequence[TimedSegment],
    audio_duration_sec: float,
    min_cue_sec: float = 2.0,
) -> List[Tuple[SyncedVisualCue, float, float, str]]:
    """Align visual cues to exact Whisper transcript timestamps (monotonic, never precedes speech)."""
    n = len(cues)
    if n == 0:
        return []

    raw_starts: List[Optional[float]] = [None] * n
    reasons: List[str] = ["interpolated"] * n

    raw_starts[0] = 0.0
    reasons[0] = "block_start"

    search_from_idx = 0
    last_time = 0.0

    for i in range(1, n):
        kws = cues[i].keywords
        if not kws:
            continue
        for seg_idx in range(search_from_idx, len(segments)):
            seg = segments[seg_idx]
            if seg.start < last_time + 0.5:
                continue
            hit = next((kw for kw in kws if kw in seg.text), None)
            if hit is not None:
                raw_starts[i] = max(last_time + min_cue_sec, seg.start)
                reasons[i] = f"matched '{hit}' @ {seg.start:.2f}s"
                last_time = raw_starts[i]
                search_from_idx = seg_idx + 1
                break

    idx = 0
    while idx < n:
        if raw_starts[idx] is not None:
            idx += 1
            continue
        prev_idx = idx - 1
        next_idx = idx
        while next_idx < n and raw_starts[next_idx] is None:
            next_idx += 1
        t_start = raw_starts[prev_idx] if raw_starts[prev_idx] is not None else 0.0
        t_end = raw_starts[next_idx] if next_idx < n and raw_starts[next_idx] is not None else audio_duration_sec
        span_count = next_idx - prev_idx
        step = max(min_cue_sec, (t_end - t_start) / float(span_count))
        for k in range(prev_idx + 1, next_idx):
            raw_starts[k] = round(t_start + step * (k - prev_idx), 3)
            reasons[k] = f"interpolated ({t_start:.1f}s..{t_end:.1f}s)"
        idx = next_idx

    final_starts = [min(max(0.0, float(t)), max(0.0, audio_duration_sec - 0.5)) for t in raw_starts]  # type: ignore[arg-type]
    for i in range(1, n):
        if final_starts[i] <= final_starts[i - 1] + 0.5:
            final_starts[i] = min(audio_duration_sec - 0.5, final_starts[i - 1] + 0.5)

    aligned: List[Tuple[SyncedVisualCue, float, float, str]] = []
    for i in range(n):
        st = round(final_starts[i], 3)
        en = round(final_starts[i + 1], 3) if i + 1 < n else round(audio_duration_sec, 3)
        if en <= st:
            en = round(st + 0.5, 3)
        aligned.append((cues[i], st, en, reasons[i]))
    return aligned


_WHISPER_MODEL_CACHE: Dict[Tuple[str, str, str], object] = {}


def _load_audio_16k_mono_float32(audio_path: Path):
    """Decode any audio file via ffmpeg to 16kHz mono float32 numpy array (avoids PyAV metadata_errors bug)."""
    import subprocess
    import numpy as np  # type: ignore

    cmd = [
        "ffmpeg", "-v", "error", "-i", str(audio_path),
        "-f", "s16le", "-acodec", "pcm_s16le", "-ac", "1", "-ar", "16000", "-",
    ]
    raw = subprocess.check_output(cmd)
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0


def transcribe_audio_faster_whisper(
    audio_path: Path,
    model_size: str = "small",
    device: str = "auto",
) -> List[TimedSegment]:
    """Run faster-whisper on Colab to get exact Japanese narration timestamps."""
    from faster_whisper import WhisperModel  # type: ignore

    compute_type = "int8"
    if device == "auto":
        try:
            import torch  # type: ignore
            device = "cuda" if torch.cuda.is_available() else "cpu"
            compute_type = "float16" if device == "cuda" else "int8"
        except ImportError:
            device = "cpu"
            compute_type = "int8"

    def _run_with(dev: str, ctype: str) -> List[TimedSegment]:
        cache_key = (model_size, dev, ctype)
        model = _WHISPER_MODEL_CACHE.get(cache_key)
        if model is None:
            model = WhisperModel(model_size, device=dev, compute_type=ctype)
            _WHISPER_MODEL_CACHE[cache_key] = model
        seg_iter, _ = model.transcribe(audio_np, language="ja", vad_filter=True)  # type: ignore[attr-defined]
        return [
            TimedSegment(start=round(s.start, 3), end=round(s.end, 3), text=s.text.strip())
            for s in seg_iter
            if s.text.strip()
        ]

    audio_np = _load_audio_16k_mono_float32(audio_path)
    try:
        return _run_with(device, compute_type)
    except RuntimeError as e:
        if device == "cuda" and ("cublas" in str(e).lower() or "cuda" in str(e).lower()):
            print(f"  [Whisper] CUDA library mismatch ({e}); falling back cleanly to CPU int8...", flush=True)
            return _run_with("cpu", "int8")
        raise


def export_synced_srt(
    all_block_segments: Sequence[Tuple[float, Sequence[TimedSegment]]],
    out_srt: Path,
) -> Path:
    """Write frame-accurate YouTube SRT from real Whisper timestamps."""
    from src.editor.timeline_builder import format_srt_timestamp

    out_srt.parent.mkdir(parents=True, exist_ok=True)
    blocks: List[str] = []
    counter = 1
    for offset, segs in all_block_segments:
        for seg in segs:
            st = format_srt_timestamp(offset + seg.start)
            en = format_srt_timestamp(offset + seg.end)
            blocks.append(f"{counter}\n{st} --> {en}\n{seg.text}\n")
            counter += 1
    out_srt.write_text("\n".join(blocks), encoding="utf-8", newline="\n")
    return out_srt
