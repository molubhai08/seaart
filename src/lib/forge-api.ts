import { GenerationEntry, GenerationSettings } from "./legacy-types";

export const DEFAULT_FORGE_URL = "http://192.168.29.133:7860";
const STORAGE_KEY_FORGE_URL = "seaart_forge_url_v1";

export interface ForgeModelItem {
  title: string;
  model_name: string;
}

export interface ForgeLoraItem {
  name: string;
  alias?: string;
  path?: string;
  filename?: string;
  previewUrl?: string;
}

export interface ForgeStatusResult {
  connected: boolean;
  models: ForgeModelItem[];
  loras: ForgeLoraItem[];
  currentModel?: string;
  error?: string;
}

export function getStoredForgeUrl(): string {
  if (typeof window === "undefined") return DEFAULT_FORGE_URL;
  try {
    return localStorage.getItem(STORAGE_KEY_FORGE_URL) || DEFAULT_FORGE_URL;
  } catch {
    return DEFAULT_FORGE_URL;
  }
}

export function setStoredForgeUrl(url: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_FORGE_URL, url.replace(/\/+$/, ""));
  } catch {
    // ignore
  }
}

export async function fetchForgeStatus(
  baseUrl: string
): Promise<ForgeStatusResult> {
  const cleanUrl = baseUrl.replace(/\/+$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);

  try {
    const outputsBase = getOutputsServerUrl(cleanUrl);
    const [optionsRes, modelsRes, lorasRes, diskLorasRes] = await Promise.all([
      fetch(`${cleanUrl}/sdapi/v1/options`, { signal: controller.signal }),
      fetch(`${cleanUrl}/sdapi/v1/sd-models`, { signal: controller.signal }).catch(
        () => null
      ),
      fetch(`${cleanUrl}/sdapi/v1/loras`, { signal: controller.signal }).catch(
        () => null
      ),
      fetch(`${outputsBase}/loras`, { signal: controller.signal }).catch(
        () => null
      ),
    ]);

    if (!optionsRes.ok) {
      throw new Error(`HTTP ${optionsRes.status}`);
    }

    const optionsData = (await optionsRes.json()) as {
      sd_model_checkpoint?: string;
    };

    let models: ForgeModelItem[] = [];
    if (modelsRes && modelsRes.ok) {
      models = await modelsRes.json();
    } else if (optionsData.sd_model_checkpoint) {
      models = [
        {
          title: optionsData.sd_model_checkpoint,
          model_name: optionsData.sd_model_checkpoint.replace(/\.[^/.]+$/, ""),
        },
      ];
    }

    let loras: ForgeLoraItem[] = [];
    if (diskLorasRes && diskLorasRes.ok) {
      const diskData = (await diskLorasRes.json()) as {
        items?: {
          id: string;
          name: string;
          filename: string;
          previewRel: string | null;
        }[];
      };
      loras = (diskData.items ?? []).map((item) => ({
        name: item.id,
        alias: item.name,
        filename: item.filename,
        previewUrl: item.previewRel
          ? `${outputsBase}/lora-files/${encodeURI(item.previewRel)}`
          : undefined,
      }));
    } else if (lorasRes && lorasRes.ok) {
      const rawLoras: ForgeLoraItem[] = await lorasRes.json();
      loras = rawLoras.filter((l) => Boolean(l && l.name));
    }

    return {
      connected: true,
      models,
      loras,
      currentModel: optionsData.sd_model_checkpoint,
    };
  } catch (err) {
    return {
      connected: false,
      models: [],
      loras: [],
      error: err instanceof Error ? err.message : "Connection failed",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function generateWithForge(
  baseUrl: string,
  settings: GenerationSettings
): Promise<{ images: string[]; seeds: number[] }> {
  const cleanUrl = baseUrl.replace(/\/+$/, "");

  const loraTags = settings.loras
    .map((l) => `<lora:${l.id}:${l.weight.toFixed(2)}>`)
    .filter((tag) => !settings.prompt.includes(tag))
    .join(" ");

  const fullPrompt = loraTags
    ? `${settings.prompt.trim()} ${loraTags}`
    : settings.prompt.trim();

  const parsedSeed =
    settings.seed !== "-1" && !Number.isNaN(Number(settings.seed))
      ? Number(settings.seed)
      : -1;

  const payload = {
    prompt: fullPrompt,
    negative_prompt: settings.negativePrompt,
    width: settings.width,
    height: settings.height,
    steps: settings.steps,
    cfg_scale: settings.cfgScale,
    sampler_name: settings.sampler,
    batch_size: settings.quantity,
    seed: parsedSeed,
    save_images: true,
    send_images: true,
    override_settings: settings.model
      ? { sd_model_checkpoint: settings.model }
      : undefined,
  };

  const res = await fetch(`${cleanUrl}/sdapi/v1/txt2img`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Forge generation failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    images?: string[];
    info?: string;
  };

  const rawImages = data.images ?? [];
  let baseSeed = Math.floor(100000 + Math.random() * 899999);
  if (data.info) {
    try {
      const parsedInfo = JSON.parse(data.info);
      if (typeof parsedInfo.seed === "number") {
        baseSeed = parsedInfo.seed;
      }
    } catch {
      // ignore
    }
  }

  return {
    images: rawImages.map((b64) =>
      b64.startsWith("data:") ? b64 : `data:image/png;base64,${b64}`
    ),
    seeds: rawImages.map((_, idx) => baseSeed + idx),
  };
}

export function getOutputsServerUrl(forgeUrl: string): string {
  try {
    const u = new URL(forgeUrl);
    u.port = "7861";
    return u.origin;
  } catch {
    return "http://192.168.29.133:7861";
  }
}

export async function fetchSavedLaptopOutputs(
  forgeUrl: string
): Promise<GenerationEntry[]> {
  const outputsBase = getOutputsServerUrl(forgeUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(`${outputsBase}/outputs`, {
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      items?: {
        id: string;
        filename: string;
        createdAt: string;
        dateLabel: string;
        timestampLabel: string;
        width: number;
        height: number;
        prompt: string;
        negativePrompt: string;
        steps: number;
        sampler: string;
        cfgScale: number;
        seed: number;
        modelName: string;
      }[];
    };

    return (data.items ?? []).map((item) => ({
      id: item.id,
      createdAt: item.createdAt,
      dateLabel: item.dateLabel,
      timestampLabel: item.timestampLabel,
      modeTag: "Txt2Img",
      modelTag: "Saved",
      modelName: item.modelName || "NL_Illustrious.safetensors",
      prompt: item.prompt || "(Saved on laptop)",
      negativePrompt: item.negativePrompt,
      width: item.width,
      height: item.height,
      steps: item.steps,
      cfgScale: item.cfgScale,
      sampler: item.sampler,
      status: "completed",
      images: [
        {
          id: `${item.id}-img`,
          url: `${outputsBase}/files/${encodeURI(item.filename)}`,
          thumbUrl: `${outputsBase}/thumb/${encodeURI(item.filename)}`,
          width: item.width,
          height: item.height,
          seed: item.seed,
        },
      ],
    }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchCharacterPrompts(
  forgeUrl: string
): Promise<Record<string, string>> {
  const outputsBase = getOutputsServerUrl(forgeUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${outputsBase}/character-prompts`, {
      signal: controller.signal,
    });
    if (!res.ok) return {};
    const data = (await res.json()) as { prompts?: Record<string, string> };
    return data.prompts ?? {};
  } catch {
    return {};
  } finally {
    clearTimeout(timer);
  }
}

export async function saveCharacterPrompt(
  forgeUrl: string,
  id: string,
  prompt: string
): Promise<Record<string, string> | null> {
  const outputsBase = getOutputsServerUrl(forgeUrl);
  try {
    const res = await fetch(`${outputsBase}/character-prompts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, prompt }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { prompts?: Record<string, string> };
    return data.prompts ?? null;
  } catch {
    return null;
  }
}
