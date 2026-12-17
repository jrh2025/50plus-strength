import type { LinkedMusicTrack } from "./types";

/**
 * 專案內建 6 首適合 50+ 居家徒手肌力訓練的背景音樂（置於 public/music/）
 */
export const BUILTIN_MUSIC_TRACKS: LinkedMusicTrack[] = [
  {
    id: "builtin_standing_tall",
    title: "Standing Tall",
    source_type: "builtin",
    uri_or_key: "/music/Standing_Tall.mp3",
  },
  {
    id: "builtin_velvet_morning_stride",
    title: "Velvet Morning Stride",
    source_type: "builtin",
    uri_or_key: "/music/Velvet_Morning_Stride.mp3",
  },
  {
    id: "builtin_cedar_tides",
    title: "Cedar Tides",
    source_type: "builtin",
    uri_or_key: "/music/Cedar_Tides.mp3",
  },
  {
    id: "builtin_spine_of_the_oak",
    title: "Spine of the Oak",
    source_type: "builtin",
    uri_or_key: "/music/Spine_of_the_Oak.mp3",
  },
  {
    id: "builtin_breathe_out_heavy_light",
    title: "Breathe Out the Heavy Light",
    source_type: "builtin",
    uri_or_key: "/music/Breathe_Out_the_Heavy_Light.mp3",
  },
  {
    id: "builtin_between_the_floorboards",
    title: "Between the Floorboards",
    source_type: "builtin",
    uri_or_key: "/music/Between_the_Floorboards.mp3",
  },
];

/** 舊版預設曲目名稱，從本機設定讀取時自動清除以免殘留於選單 */
export const LEGACY_DEFAULT_SONGS = new Set([
  "甜蜜蜜",
  "望春風",
  "月亮代表我的心",
  "快樂頌（輕快演奏版）",
]);
