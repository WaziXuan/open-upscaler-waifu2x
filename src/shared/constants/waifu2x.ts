export const WAIFU2X_MODEL_DIRS = [
  "models-cunet",
  "models-upconv_7_anime_style_art_rgb",
  "models-upconv_7_photo"
] as const;

export type Waifu2xModelDir = (typeof WAIFU2X_MODEL_DIRS)[number];
