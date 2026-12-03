import { GenerationEntry, GenerationSettings } from "./legacy-types";

export const RANDOM_PROMPTS: string[] = [
  "A woman lies in a bath surrounded by rose petals, water reflections, soft cinematic lighting, ultra detailed",
  "masterpiece, high_quality, highres, flat_colors, gradient, woman, hair_bun, braided, twin_tails, fluffy_leg_warmers",
  "cyberpunk street market at night, neon rain, holographic signs, lone traveler in trench coat, 8k, volumetric fog",
  "cozy sunlit greenhouse studio, botanical illustrations, watercolor aesthetic, warm golden hour, studio ghibli inspired",
  "epic fantasy floating citadel above clouds, glowing crystal spires, dramatic sunset sky, concept art",
];

export const AVAILABLE_MODELS: { name: string; tag: "SDXL" | "Default" | "Flux"; desc: string }[] = [
  { name: "NL Illustrious", tag: "SDXL", desc: "Vibrant anime & illustration SDXL checkpoint" },
  { name: "SeaArt Film V2", tag: "SDXL", desc: "Photorealistic cinematic lighting & portraits" },
  { name: "Animagine XL 3.1", tag: "SDXL", desc: "High-detail anime & character art" },
  { name: "Flux.1 Dev", tag: "Flux", desc: "Next-gen prompt adherence & typography" },
  { name: "Realistic Vision V6", tag: "Default", desc: "Classic SD 1.5 photorealistic model" },
];

export const AVAILABLE_LORAS: { id: string; name: string }[] = [
  { id: "flat-color", name: "Flat Color Aesthetic" },
  { id: "detail-tweaker", name: "Detail Tweaker XL" },
  { id: "cinematic-glow", name: "Cinematic Rim Light" },
  { id: "lineart-pro", name: "Crisp Anime Lineart" },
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
  "Square 1:1": { width: 1024, height: 1024 },
  "Vertical 9:16": { width: 736, height: 1304 },
  "Landscape 16:9": { width: 1304, height: 736 },
};

export const DEFAULT_SETTINGS: GenerationSettings = {
  mode: "Text to Image",
  tab: "SDXL",
  prompt:
    "masterpiece, high_quality, highres, flat_colors, gradient, woman, hair_bun, braided, twin_tails, fluffy_leg_warmers",
  negativePrompt: "lowres, bad anatomy, bad hands, blurry, watermark, text, signature",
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

/**
 * Generates a deterministic, rich SVG data URI artwork so demo generations
 * render crisp, colorful visuals at the exact requested aspect ratio without external network dependencies.
 */
export function createArtworkDataUrl(
  prompt: string,
  width: number,
  height: number,
  seed: number,
  paletteIndex?: number
): string {
  const palettes = [
    ["#0f172a", "#312e81", "#7c3aed", "#06b6d4", "#f472b6"],
    ["#18181b", "#1e3a8a", "#2563eb", "#22d3ee", "#a78bfa"],
    ["#141e30", "#243b55", "#0d9488", "#34d399", "#fde047"],
    ["#1f1128", "#4c1d95", "#db2777", "#f97316", "#facc15"],
    ["#090d16", "#1e293b", "#4f46e5", "#ec4899", "#38bdf8"],
  ];
  const idx = paletteIndex !== undefined ? paletteIndex % palettes.length : Math.abs(seed) % palettes.length;
  const [bg1, bg2, c1, c2, c3] = palettes[idx];

  const cx1 = 20 + (seed % 55);
  const cy1 = 20 + ((seed * 7) % 50);
  const cx2 = 30 + ((seed * 13) % 55);
  const cy2 = 35 + ((seed * 17) % 50);
  const shortPrompt = prompt.slice(0, 48).replace(/[<>&"']/g, "");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <defs>
      <linearGradient id="bg-${seed}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="55%" stop-color="${bg2}"/>
        <stop offset="100%" stop-color="${bg1}"/>
      </linearGradient>
      <radialGradient id="orb1-${seed}" cx="${cx1}%" cy="${cy1}%" r="55%">
        <stop offset="0%" stop-color="${c1}" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="${c1}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="orb2-${seed}" cx="${cx2}%" cy="${cy2}%" r="50%">
        <stop offset="0%" stop-color="${c2}" stop-opacity="0.75"/>
        <stop offset="100%" stop-color="${c2}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="ribbon-${seed}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${c2}" stop-opacity="0.6"/>
        <stop offset="50%" stop-color="${c3}" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="${c1}" stop-opacity="0.6"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bg-${seed})"/>
    <rect width="${width}" height="${height}" fill="url(#orb1-${seed})"/>
    <rect width="${width}" height="${height}" fill="url(#orb2-${seed})"/>
    <circle cx="${width * 0.5}" cy="${height * 0.42}" r="${Math.min(width, height) * 0.24}" fill="url(#ribbon-${seed})" opacity="0.55"/>
    <path d="M 0 ${height * 0.68} Q ${width * 0.35} ${height * 0.52} ${width * 0.65} ${height * 0.72} T ${width} ${height * 0.62} L ${width} ${height} L 0 ${height} Z" fill="${bg1}" opacity="0.55"/>
    <path d="M 0 ${height * 0.78} Q ${width * 0.45} ${height * 0.64} ${width} ${height * 0.8} L ${width} ${height} L 0 ${height} Z" fill="${c1}" opacity="0.22"/>
    <rect x="${width * 0.06}" y="${height - 54}" width="${width * 0.88}" height="34" rx="10" fill="#090b12" fill-opacity="0.58"/>
    <text x="${width * 0.1}" y="${height - 32}" fill="#e2e8f0" font-family="system-ui, sans-serif" font-size="${Math.max(14, Math.round(width * 0.025))}" opacity="0.85">${shortPrompt}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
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
      "cozy bedroom at night, soft moonlight through curtains, warm bedside lamp, anime aesthetic, detailed interior, serene atmosphere",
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
        url: createArtworkDataUrl("cozy bedroom at night, soft moonlight", 736, 1024, 482910, 0),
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
        url: createArtworkDataUrl("A woman lies in a bath surrounded by rose petals", 832, 1216, 913044, 3),
        width: 832,
        height: 1216,
        seed: 913044,
      },
    ],
  },
];
