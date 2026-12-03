import { assetUrl } from "./mock-data";

export interface TrendingModel {
  id: string;
  name: string;
  badge?: "HOT" | "NEW" | "Beta";
  type: "Checkpoint" | "LoRA" | "Video";
  rating: string;
  runs: string;
  coverUrl: string;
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
  coverUrl: string;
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
    coverUrl: assetUrl("/images/model-1.jpg"),
  },
  {
    id: "m2",
    name: "NL Illustrious",
    badge: "HOT",
    type: "Checkpoint",
    rating: "4.8",
    runs: "940K",
    coverUrl: assetUrl("/images/model-2.jpg"),
  },
  {
    id: "m3",
    name: "Seedance 2.5",
    badge: "NEW",
    type: "Video",
    rating: "4.9",
    runs: "610K",
    coverUrl: assetUrl("/images/model-3.jpg"),
  },
  {
    id: "m4",
    name: "MiniMax H3",
    badge: "HOT",
    type: "Video",
    rating: "4.7",
    runs: "530K",
    coverUrl: assetUrl("/images/model-4.jpg"),
  },
  {
    id: "m5",
    name: "SeaArt Film V2",
    type: "Checkpoint",
    rating: "4.8",
    runs: "820K",
    coverUrl: assetUrl("/images/model-5.jpg"),
  },
  {
    id: "m6",
    name: "Animagine XL 3.1",
    type: "Checkpoint",
    rating: "4.9",
    runs: "1.5M",
    coverUrl: assetUrl("/images/model-6.jpg"),
  },
];

export const AI_TOOLS_SHOWCASE: AIToolCard[] = [
  {
    id: "t1",
    title: "Text to Image (Legacy)",
    desc: "Classic SDXL & LoRA parameter drawer with Private Channel feed.",
    tag: "Image",
    badge: "HOT",
    coverUrl: assetUrl("/images/model-2.jpg"),
  },
  {
    id: "t2",
    title: "Image to Video",
    desc: "Animate any portrait or scene with smooth cinematic motion.",
    tag: "Video",
    badge: "NEW",
    coverUrl: assetUrl("/images/model-4.jpg"),
  },
  {
    id: "t3",
    title: "AI Face & Portrait",
    desc: "Studio-grade lighting, outfit swap, and high-res restoration.",
    tag: "App",
    coverUrl: assetUrl("/images/model-1.jpg"),
  },
  {
    id: "t4",
    title: "Flux.1 Studio",
    desc: "Ultra-sharp typography and complex multi-subject compositions.",
    tag: "Image",
    badge: "NEW",
    coverUrl: assetUrl("/images/model-5.jpg"),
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
    title: "Golden Hour Portrait",
    prompt:
      "editorial portrait in warm golden hour sunlight, shallow depth of field, natural skin texture, 85mm f/1.4",
    creator: "ダン",
    avatarBg: "bg-pink-500",
    category: "Photorealistic",
    model: "SeaArt Film V2",
    likes: 72,
    views: "326",
    width: 736,
    height: 1104,
    imageUrl: assetUrl("/images/post-1.jpg"),
  },
  {
    id: "p2",
    title: "Misty Valley Dawn",
    prompt:
      "dramatic mountain valley at sunrise, mist drifting over emerald pine forest, cinematic landscape, 8k",
    creator: "SeaArt Official",
    avatarBg: "bg-indigo-500",
    category: "3D & Concept",
    model: "Flux.1 Dev",
    likes: 1900,
    views: "4.7K",
    width: 832,
    height: 1024,
    isVideo: true,
    imageUrl: assetUrl("/images/post-2.jpg"),
  },
  {
    id: "p3",
    title: "Editorial Studio Look",
    prompt:
      "high fashion studio portrait, soft rim lighting, clean minimalist backdrop, crisp detail",
    creator: "Slender",
    avatarBg: "bg-orange-500",
    category: "Photorealistic",
    model: "SeaArt Film V2",
    likes: 48,
    views: "214",
    width: 736,
    height: 1180,
    imageUrl: assetUrl("/images/post-3.jpg"),
  },
  {
    id: "p4",
    title: "Emerald Cascade",
    prompt:
      "serene forest waterfall, long exposure silky water, lush moss, soft diffused daylight",
    creator: "LunaAI",
    avatarBg: "bg-purple-500",
    category: "SDXL",
    model: "NL Illustrious",
    likes: 318,
    views: "1.4K",
    width: 832,
    height: 1216,
    imageUrl: assetUrl("/images/post-4.jpg"),
  },
  {
    id: "p5",
    title: "Alpine Mirror Lake",
    prompt:
      "crystal clear alpine lake reflecting snow-capped peaks, serene blue hour, wide angle photography",
    creator: "KuroByte",
    avatarBg: "bg-cyan-500",
    category: "3D & Concept",
    model: "Kling Image 4.0",
    likes: 512,
    views: "2.8K",
    width: 1024,
    height: 1024,
    isVideo: true,
    imageUrl: assetUrl("/images/post-5.jpg"),
  },
  {
    id: "p6",
    title: "Cozy Blanket Companion",
    prompt:
      "masterpiece, high_quality, warm indoor lighting, cozy aesthetic, soft bokeh, ultra detailed",
    creator: "MiyuChan",
    avatarBg: "bg-emerald-500",
    category: "SDXL",
    model: "NL Illustrious",
    likes: 164,
    views: "890",
    width: 736,
    height: 1280,
    imageUrl: assetUrl("/images/post-6.jpg"),
  },
  {
    id: "p7",
    title: "Highland Horizon",
    prompt:
      "sweeping mountain ridge under dramatic clouds, golden sunbeams, epic cinematic scale",
    creator: "Aether",
    avatarBg: "bg-amber-500",
    category: "Anime",
    model: "Animagine XL 3.1",
    likes: 429,
    views: "1.9K",
    width: 1200,
    height: 800,
    imageUrl: assetUrl("/images/post-7.jpg"),
  },
  {
    id: "p8",
    title: "Winter Peak Motion",
    prompt:
      "fluid aerial drone orbit over snowy mountain peaks, crisp winter sunlight, 60fps cinematic",
    creator: "StudioX",
    avatarBg: "bg-teal-500",
    category: "Video",
    model: "Seedance 2.5",
    likes: 880,
    views: "5.2K",
    width: 832,
    height: 1120,
    isVideo: true,
    imageUrl: assetUrl("/images/post-8.jpg"),
  },
];
