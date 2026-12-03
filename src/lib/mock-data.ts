import { GenerationEntry, GenerationSettings } from "./legacy-types";

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function assetUrl(path: string): string {
  return `${BASE_PATH}${path}`;
}

export const RANDOM_PROMPTS: string[] = [
  "A woman lies in a bath surrounded by rose petals, water reflections, soft cinematic lighting, ultra detailed",
  "masterpiece, high_quality, highres, flat_colors, gradient, woman, hair_bun, braided, twin_tails, fluffy_leg_warmers",
  "cyberpunk street market at night, neon rain, holographic signs, lone traveler in trench coat, 8k, volumetric fog",
  "cozy sunlit greenhouse studio, botanical illustrations, watercolor aesthetic, warm golden hour, studio ghibli inspired",
  "epic fantasy floating citadel above clouds, glowing crystal spires, dramatic sunset sky, concept art",
];

export const AVAILABLE_MODELS: {
  name: string;
  tag: "SDXL" | "Default" | "Flux";
  desc: string;
}[] = [
  {
    name: "NL Illustrious",
    tag: "SDXL",
    desc: "Vibrant anime & illustration SDXL checkpoint",
  },
  {
    name: "SeaArt Film V2",
    tag: "SDXL",
    desc: "Photorealistic cinematic lighting & portraits",
  },
  {
    name: "Animagine XL 3.1",
    tag: "SDXL",
    desc: "High-detail anime & character art",
  },
  {
    name: "Flux.1 Dev",
    tag: "Flux",
    desc: "Next-gen prompt adherence & typography",
  },
  {
    name: "Realistic Vision V6",
    tag: "Default",
    desc: "Classic SD 1.5 photorealistic model",
  },
];

export const AVAILABLE_LORAS: { id: string; name: string; previewUrl: string }[] = [
  { id: "sdxl.vae", name: "Nana Style (SDXL)", previewUrl: assetUrl("/images/lora-nana.webp") },
  { id: "flat-color", name: "Flat Color Aesthetic", previewUrl: assetUrl("/images/post-1.jpg") },
  { id: "detail-tweaker", name: "Detail Tweaker XL", previewUrl: assetUrl("/images/post-3.jpg") },
  { id: "cinematic-glow", name: "Cinematic Rim Light", previewUrl: assetUrl("/images/post-2.jpg") },
  { id: "lineart-pro", name: "Crisp Anime Lineart", previewUrl: assetUrl("/images/post-6.jpg") },
];

export const SAMPLERS: string[] = [
  "Euler a",
  "DPM++ 2M Karras",
  "DPM++ SDE Karras",
  "DDIM",
  "UniPC",
];

export const SIZE_PRESETS: Record<string, { width: number; height: number }> = {
  "Portrait 2:3": { width: 832, height: 1216 },
  "Portrait 4:5": { width: 896, height: 1120 },
  "Fast 4:5": { width: 768, height: 960 },
  "Square 1:1": { width: 1024, height: 1024 },
  "Vertical 9:16": { width: 736, height: 1304 },
  "Landscape 16:9": { width: 1304, height: 736 },
};

export const DEFAULT_SETTINGS: GenerationSettings = {
  mode: "Text to Image",
  tab: "SDXL",
  prompt:
    "masterpiece, high_quality, highres, flat_colors, gradient, woman, hair_bun, braided, twin_tails, fluffy_leg_warmers",
  negativePrompt:
    "lowres, bad anatomy, bad hands, blurry, watermark, text, signature",
  freeCreation: false,
  model: "NL Illustrious",
  loras: [],
  refiner: false,
  quantity: 1,
  sizePreset: "Customization",
  width: 736,
  height: 1304,
  sampler: "Euler a",
  steps: 28,
  cfgScale: 7,
  seed: "-1",
};

const REAL_IMAGE_POOL = [
  "/images/gen-1.jpg",
  "/images/gen-2.jpg",
  "/images/post-1.jpg",
  "/images/post-2.jpg",
  "/images/post-3.jpg",
  "/images/post-4.jpg",
  "/images/post-5.jpg",
  "/images/post-6.jpg",
  "/images/post-7.jpg",
  "/images/post-8.jpg",
];

export function pickGeneratedImageUrl(seed: number): string {
  const idx = Math.abs(seed) % REAL_IMAGE_POOL.length;
  return assetUrl(REAL_IMAGE_POOL[idx]);
}

export const INITIAL_HISTORY: GenerationEntry[] = [
  {
    id: "gen-old-1",
    createdAt: "2026-11-19T12:43:56.000Z",
    dateLabel: "2026-11-19",
    timestampLabel: "2026/11/19 12:43:56",
    modeTag: "Txt2Img",
    modelTag: "SDXL",
    modelName: "NL Illustrious",
    prompt:
      "cozy bedroom at night, soft moonlight through curtains, warm bedside lamp, cinematic photography, serene atmosphere",
    negativePrompt: "lowres, blurry, watermark",
    width: 736,
    height: 1024,
    steps: 28,
    cfgScale: 7,
    sampler: "Euler a",
    status: "completed",
    images: [
      {
        id: "img-old-1a",
        url: assetUrl("/images/gen-1.jpg"),
        width: 736,
        height: 1024,
        seed: 482910,
      },
    ],
  },
  {
    id: "gen-old-2",
    createdAt: "2026-11-24T18:15:22.000Z",
    dateLabel: "2026-11-24",
    timestampLabel: "2026/11/24 18:15:22",
    modeTag: "Txt2Img",
    modelTag: "SDXL",
    modelName: "SeaArt Film V2",
    prompt:
      "A woman lies in a bath surrounded by rose petals, water reflections, soft cinematic lighting, ultra detailed",
    negativePrompt: "lowres, bad anatomy, watermark",
    width: 832,
    height: 1216,
    steps: 30,
    cfgScale: 6.5,
    sampler: "DPM++ 2M Karras",
    status: "completed",
    images: [
      {
        id: "img-old-2a",
        url: assetUrl("/images/gen-2.jpg"),
        width: 832,
        height: 1216,
        seed: 913044,
      },
    ],
  },
];
