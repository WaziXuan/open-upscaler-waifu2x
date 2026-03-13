import type { EngineDefinition } from "../../../shared/types/engine";

export const realesrganDefinition: EngineDefinition = {
  id: "realesrgan-ncnn-vulkan",
  displayName: "Real-ESRGAN (reserved)",
  description: "Reserved adapter slot for V1.1.",
  supportsBatch: true,
  supportedInputExtensions: [".png", ".jpg", ".jpeg", ".webp", ".bmp"],
  supportedOutputExtensions: [".png", ".jpg", ".webp"],
  params: []
};
