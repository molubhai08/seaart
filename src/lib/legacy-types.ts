export type StudioTab = "Default" | "SDXL" | "Video Generation" | "Studio";

export type GenerationMode = "Text to Image" | "Image to Image" | "ControlNet";

export type ImageSizePreset =
  | "Customization"
  | "Portrait 2:3"
  | "Portrait 4:5"
  | "Fast 4:5"
  | "Square 1:1"
  | "Vertical 9:16"
  | "Landscape 16:9";

export interface LoraItem {
  id: string;
  name: string;
  weight: number;
}

export interface GenerationSettings {
  mode: GenerationMode;
  tab: StudioTab;
  prompt: string;
  negativePrompt: string;
  freeCreation: boolean;
  model: string;
  loras: LoraItem[];
  refiner: boolean;
  quantity: number;
  sizePreset: ImageSizePreset;
  width: number;
  height: number;
  sampler: string;
  steps: number;
  cfgScale: number;
  seed: string;
}

export interface GeneratedImage {
  id: string;
  url: string;
  thumbUrl?: string;
  width: number;
  height: number;
  seed: number;
}

export interface GenerationEntry {
  id: string;
  createdAt: string; // ISO string
  dateLabel: string; // e.g. 2026-12-03
  timestampLabel: string; // e.g. 2026/12/03 11:48:10
  modeTag: string; // e.g. Txt2Img
  modelTag: string; // e.g. SDXL
  modelName: string;
  prompt: string;
  negativePrompt?: string;
  width: number;
  height: number;
  steps: number;
  cfgScale: number;
  sampler: string;
  loras?: LoraItem[];
  refiner?: boolean;
  mode?: GenerationMode;
  tab?: StudioTab;
  status: "generating" | "completed";
  images: GeneratedImage[];
}
