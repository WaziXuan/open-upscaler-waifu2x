import type { EngineDefinition } from "../../../shared/types/engine";
import { WAIFU2X_MODEL_DIRS } from "../../../shared/constants/waifu2x";

export const waifu2xDefinition: EngineDefinition = {
  id: "waifu2x-ncnn-vulkan",
  displayName: "waifu2x-ncnn-vulkan",
  description: "Classic image upscaler with Vulkan backend.",
  supportsBatch: true,
  supportedInputExtensions: [".png", ".jpg", ".jpeg", ".webp", ".bmp"],
  supportedOutputExtensions: [".png", ".jpg", ".webp"],
  params: [
    {
      key: "scale",
      label: "Scale",
      type: "select",
      required: true,
      defaultValue: 2,
      options: [
        { label: "1x", value: 1 },
        { label: "2x", value: 2 },
        { label: "4x", value: 4 },
        { label: "8x", value: 8 }
      ]
    },
    {
      key: "noise",
      label: "Noise",
      type: "select",
      required: false,
      defaultValue: -1,
      options: [
        { label: "-1", value: -1 },
        { label: "0", value: 0 },
        { label: "1", value: 1 },
        { label: "2", value: 2 },
        { label: "3", value: 3 }
      ]
    },
    {
      key: "tileSize",
      label: "Tile Size",
      type: "number",
      required: false,
      advanced: true
    },
    {
      key: "gpuId",
      label: "GPU ID",
      type: "number",
      required: false,
      advanced: true
    },
    {
      key: "tta",
      label: "TTA",
      type: "boolean",
      required: false,
      defaultValue: false,
      advanced: true
    },
    {
      key: "model",
      label: "Model",
      type: "select",
      required: false,
      defaultValue: "models-cunet",
      options: WAIFU2X_MODEL_DIRS.map((model) => ({ label: model, value: model })),
      advanced: true
    }
  ]
};
