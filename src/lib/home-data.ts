import { createArtworkDataUrl } from "./mock-data";

export interface TrendingModel {
  id: string;
  name: string;
  badge?: "HOT" | "NEW" | "Beta";
  type: "Checkpoint" | "LoRA" | "Video";
  rating: string;
  runs: string;
  gradient: string;
}

export interface CommunityPost {
  id: string;
  title: string;
  prompt: string;
  creator: string;
  avatarBg: string;
  category: "Anime" | "Photorealistic" | "SDXL" | "3D & Concept" | "Video";
  model: string;
  likes: number;
  views: string;
  width: number;
  height: number;
  isVideo?: boolean;
  imageUrl: string;
}

export interface AIToolCard {
  id: string;
  title: string;
  desc: string;
  tag: "Image" | "Video" | "App";
  badge?: "HOT" | "NEW";
  accent: string;
}

export const SEARCH_SCOPES = [
  "All",
  "AI Apps",
  "Model",
  "AI Characters",
  "Workflow",
  "Image",
  "AI Video",
  "Post",
  "User",
];

export const TRENDING_MODELS: TrendingModel[] = [
  {
    id: "m1",
    name: "Kling Image 4.0",
    badge: "NEW",
    type: "Checkpoint",
    rating: "4.9",
    runs: "1.2M",
    gradient: "from-violet-600/30 via-fuchsia-500/20 to-cyan-500/20",
  },
  {
    id: "m2",
    name: "NL Illustrious",
    badge: "HOT",
    type: "Checkpoint",
    rating: "4.8",
    runs: "940K",
    gradient: "from-blue-600/30 via-cyan-500/20 to-emerald-500/20",
  },
  {
    id: "m3",
    name: "Seedance 2.5",
    badge: "NEW",
    type: "Video",
    rating: "4.9",
    runs: "610K",
    gradient: "from-amber-500/25 via-rose-500/20 to-purple-600/25",
  },
  {
    id: "m4",
    name: "MiniMax H3",
    badge: "HOT",
    type: "Video",
    rating: "4.7",
    runs: "530K",
    gradient: "from-emerald-500/25 via-teal-500/20 to-blue-600/25",
  },
  {
    id: "m5",
    name: "SeaArt Film V2",
    type: "Checkpoint",
    rating: "4.8",
    runs: "820K",
    gradient: "from-indigo-600/30 via-purple-500/20 to-pink-500/20",
  },
  {
    id: "m6",
    name: "Animagine XL 3.1",
    type: "Checkpoint",
    rating: "4.9",
    runs: "1.5M",
    gradient: "from-pink-600/25 via-rose-500/20 to-amber-500/20",
  },
];

export const AI_TOOLS_SHOWCASE: AIToolCard[] = [
  {
    id: "t1",
    title: "Text to Image (Legacy)",
    desc: "Classic SDXL & LoRA parameter drawer with Private Channel feed.",
    tag: "Image",
    badge: "HOT",
    accent: "from-blue-500 to-cyan-400",
  },
  {
    id: "t2",
    title: "Image to Video",
    desc: "Animate any portrait or scene with smooth cinematic motion.",
    tag: "Video",
    badge: "NEW",
    accent: "from-purple-500 to-pink-500",
  },
  {
    id: "t3",
    title: "AI Face & Portrait",
    desc: "Studio-grade lighting, outfit swap, and high-res restoration.",
    tag: "App",
    accent: "from-emerald-500 to-teal-400",
  },
  {
    id: "t4",
    title: "Flux.1 Studio",
    desc: "Ultra-sharp typography and complex multi-subject compositions.",
    tag: "Image",
    badge: "NEW",
    accent: "from-amber-500 to-orange-500",
  },
];

export const COMMUNITY_CATEGORIES = [
  "All",
  "Anime",
  "Photorealistic",
  "SDXL",
  "3D & Concept",
  "Video",
] as const;

export const COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: "p1",
    title: "Cardboard Heroine",
    prompt:
      "anime girl in cardboard armor, sunset rooftop, warm orange light, expressive eyes, vibrant illustration",
    creator: "ダン",
    avatarBg: "bg-pink-500",
    category: "Anime",
    model: "NL Illustrious",
    likes: 72,
    views: "326",
    width: 736,
    height: 1120,
    imageUrl: createArtworkDataUrl(
      "anime girl cardboard armor sunset rooftop",
      736,
      1120,
      101,
      3
    ),
  },
  {
    id: "p2",
    title: "Midtown Rainy Walk",
    prompt:
      "street photography in Manhattan, shallow depth of field, golden hour reflections, 35mm film grain",
    creator: "SeaArt Official",
    avatarBg: "bg-indigo-500",
    category: "Photorealistic",
    model: "SeaArt Film V2",
    likes: 1900,
    views: "4.7K",
    width: 832,
    height: 1024,
    isVideo: true,
    imageUrl: createArtworkDataUrl(
      "street photography Manhattan golden hour",
      832,
      1024,
      202,
      1
    ),
  },
  {
    id: "p3",
    title: "IceCold Orange Soda",
    prompt:
      "vibrant pop art anime poster, sparkling orange soda can, dynamic splashes, crisp lineart",
    creator: "Slender",
    avatarBg: "bg-orange-500",
    category: "Anime",
    model: "Animagine XL 3.1",
    likes: 48,
    views: "214",
    width: 736,
    height: 1200,
    imageUrl: createArtworkDataUrl(
      "pop art anime poster sparkling orange soda",
      736,
      1200,
      303,
      3
    ),
  },
  {
    id: "p4",
    title: "Rose Petal Bath",
    prompt:
      "A woman lies in a bath surrounded by rose petals, water reflections, soft cinematic lighting, ultra detailed",
    creator: "LunaAI",
    avatarBg: "bg-purple-500",
    category: "SDXL",
    model: "SeaArt Film V2",
    likes: 318,
    views: "1.4K",
    width: 832,
    height: 1216,
    imageUrl: createArtworkDataUrl(
      "rose petals water reflections soft cinematic",
      832,
      1216,
      404,
      0
    ),
  },
  {
    id: "p5",
    title: "Neon Cyber Market",
    prompt:
      "cyberpunk street market at night, neon rain, holographic signs, lone traveler in trench coat, volumetric fog",
    creator: "KuroByte",
    avatarBg: "bg-cyan-500",
    category: "3D & Concept",
    model: "Flux.1 Dev",
    likes: 512,
    views: "2.8K",
    width: 1024,
    height: 1024,
    isVideo: true,
    imageUrl: createArtworkDataUrl(
      "cyberpunk street market neon rain holographic",
      1024,
      1024,
      505,
      4
    ),
  },
  {
    id: "p6",
    title: "Twin Tails & Leg Warmers",
    prompt:
      "masterpiece, high_quality, highres, flat_colors, gradient, woman, hair_bun, braided, twin_tails, fluffy_leg_warmers",
    creator: "MiyuChan",
    avatarBg: "bg-emerald-500",
    category: "SDXL",
    model: "NL Illustrious",
    likes: 164,
    views: "890",
    width: 736,
    height: 1304,
    imageUrl: createArtworkDataUrl(
      "flat_colors gradient hair_bun twin_tails",
      736,
      1304,
      606,
      2
    ),
  },
  {
    id: "p7",
    title: "Floating Citadel",
    prompt:
      "epic fantasy floating citadel above clouds, glowing crystal spires, dramatic sunset sky, concept art",
    creator: "Aether",
    avatarBg: "bg-amber-500",
    category: "3D & Concept",
    model: "Flux.1 Dev",
    likes: 429,
    views: "1.9K",
    width: 1200,
    height: 800,
    imageUrl: createArtworkDataUrl(
      "floating citadel above clouds crystal spires",
      1200,
      800,
      707,
      0
    ),
  },
  {
    id: "p8",
    title: "Seedance Motion Reel",
    prompt:
      "fluid kinetic dance in bioluminescent forest, slow motion camera orbit, 60fps cinematic",
    creator: "StudioX",
    avatarBg: "bg-teal-500",
    category: "Video",
    model: "Seedance 2.5",
    likes: 880,
    views: "5.2K",
    width: 832,
    height: 1120,
    isVideo: true,
    imageUrl: createArtworkDataUrl(
      "bioluminescent forest slow motion camera orbit",
      832,
      1120,
      808,
      2
    ),
  },
];
