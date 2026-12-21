/** 共通SE・環境音プリセット（public/audio/ 配下に配置する想定） */
export const SFX_PRESETS: Record<string, string> = {
  notify: "audio/sfx/hud_notify.wav",
  buff: "audio/sfx/hud_buff.wav",
  debuff: "audio/sfx/hud_debuff.wav",
  callout: "audio/sfx/hud_ping.wav",
  impact: "audio/sfx/hit_impact.wav",
};

export const AMBIENCE_PRESETS: Record<string, string> = {
  forest: "audio/ambience/forest_wind_loop.mp3",
  river: "audio/ambience/mountain_river_loop.mp3",
  snow_wind: "audio/ambience/winter_wind_snow_loop.mp3",
  underwater: "audio/ambience/deep_ocean_loop.mp3",
  plains: "audio/ambience/open_meadow_loop.mp3",
};
