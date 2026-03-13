export type EngineId = "waifu2x-ncnn-vulkan" | "realesrgan-ncnn-vulkan";

export type ParamType = "string" | "number" | "boolean" | "select" | "path";

export interface EngineParamOption {
  label: string;
  value: string | number;
}

export interface EngineParamSchema {
  key: string;
  label: string;
  type: ParamType;
  required: boolean;
  defaultValue?: string | number | boolean;
  min?: number;
  max?: number;
  options?: EngineParamOption[];
  advanced?: boolean;
}

export interface EngineDefinition {
  id: EngineId;
  displayName: string;
  description: string;
  supportsBatch: boolean;
  supportedInputExtensions: string[];
  supportedOutputExtensions: string[];
  params: EngineParamSchema[];
}
