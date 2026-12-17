"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import SettingsPanel from "@/components/SettingsPanel";
import PrivateChannelFeed from "@/components/PrivateChannelFeed";
import {
  GenerationEntry,
  GenerationSettings,
  ImageSizePreset,
  LoraItem,
} from "@/lib/legacy-types";
import {
  AVAILABLE_MODELS,
  DEFAULT_SETTINGS,
  INITIAL_HISTORY,
  SIZE_PRESETS,
  pickGeneratedImageUrl,
} from "@/lib/mock-data";
import {
  DEFAULT_FORGE_URL,
  ForgeLoraItem,
  ForgeModelItem,
  fetchForgeStatus,
  fetchSavedLaptopOutputs,
  generateWithForge,
  getStoredForgeUrl,
  setStoredForgeUrl,
} from "@/lib/forge-api";

const STORAGE_KEY_HISTORY = "seaart_legacy_history_v2";
const STORAGE_KEY_STAMINA = "seaart_legacy_stamina_v1";

function formatDateLabels(d: Date) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return {
    dateLabel: `${yyyy}-${mm}-${dd}`,
    timestampLabel: `${yyyy}/${mm}/${dd} ${hh}:${min}:${ss}`,
  };
}

function LegacyStudioInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPrompt = searchParams.get("prompt");
  const initialModel = searchParams.get("model");

  const [settings, setSettings] = useState<GenerationSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...(initialPrompt ? { prompt: initialPrompt } : {}),
    ...(initialModel ? { model: initialModel } : {}),
  }));
  const [history, setHistory] = useState<GenerationEntry[]>(INITIAL_HISTORY);
  const [stamina, setStamina] = useState<number>(180);
  const [mobileView, setMobileView] = useState<"settings" | "channel">("settings");
  const [activeQueueCount, setActiveQueueCount] = useState(0);

  // Forge laptop server state
  const [forgeUrl, setForgeUrl] = useState<string>(DEFAULT_FORGE_URL);
  const [forgeConnected, setForgeConnected] = useState(false);
  const [forgeChecking, setForgeChecking] = useState(false);
  const [forgeModels, setForgeModels] = useState<ForgeModelItem[]>([]);
  const [forgeLoras, setForgeLoras] = useState<ForgeLoraItem[]>([]);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const queueRef = useRef<{ id: string; snapshot: GenerationSettings; useForge: boolean; url: string }[]>([]);
  const isProcessingRef = useRef(false);

  const checkForge = useCallback(async (urlToCheck: string) => {
    setForgeChecking(true);
    const [res, savedItems] = await Promise.all([
      fetchForgeStatus(urlToCheck),
      fetchSavedLaptopOutputs(urlToCheck),
    ]);
    setForgeConnected(res.connected);
    setForgeModels(res.models);
    setForgeLoras(res.loras);
    setForgeChecking(false);

    if (savedItems.length > 0) {
      setHistory((prev) => {
        const queuedIds = new Set(queueRef.current.map((q) => q.id));
        const nowMs = Date.now();
        // Clean up stale "generating" entries from previous sessions that are not in the active queue
        const cleaned = prev.filter((e) => {
          if (e.status !== "generating") return true;
          if (queuedIds.has(e.id)) return true;
          return nowMs - new Date(e.createdAt).getTime() < 180000;
        });

        const existingIds = new Set(cleaned.map((e) => e.id));
        const newDiskItems = savedItems.filter((s) => !existingIds.has(s.id));
        if (newDiskItems.length === 0 && cleaned.length === prev.length) return prev;
        return [...cleaned, ...newDiskItems].sort((a, b) =>
          a.createdAt.localeCompare(b.createdAt)
        );
      });
    }

    if (res.connected && res.models.length > 0) {
      setSettings((prev) => {
        const match = res.models.find((m) =>
          m.title.toLowerCase().includes("illustrious")
        );
        if (match && !res.models.some((m) => m.title === prev.model)) {
          return { ...prev, model: match.title };
        }
        return prev;
      });
    }
  }, []);

  useEffect(() => {
    const savedUrl = getStoredForgeUrl();
    setForgeUrl(savedUrl);
    checkForge(savedUrl);
  }, [checkForge]);

  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem(STORAGE_KEY_HISTORY);
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const nowMs = Date.now();
          const sanitized = parsed.filter(
            (e: GenerationEntry) =>
              e.status !== "generating" ||
              nowMs - new Date(e.createdAt).getTime() < 180000
          );
          if (sanitized.length > 0) {
            setHistory(sanitized);
          }
        }
      }
      const savedStamina = localStorage.getItem(STORAGE_KEY_STAMINA);
      if (savedStamina) {
        const n = Number(savedStamina);
        if (!Number.isNaN(n)) setStamina(n);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      // Avoid storing huge base64 PNGs in localStorage (5MB limit); keep latest 50 URL-backed entries
      const compact = history
        .slice(-50)
        .filter((e) => e.status === "completed")
        .map((e) => ({
          ...e,
          images: e.images.map((img) => ({
            ...img,
            url: img.url.startsWith("data:image/png;base64,")
              ? img.thumbUrl || ""
              : img.url,
          })),
        }))
        .filter((e) => e.images.every((img) => Boolean(img.url)));
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(compact));
    } catch {
      // ignore
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_STAMINA, String(stamina));
    } catch {
      // ignore
    }
  }, [stamina]);

  // Live poll :7861/outputs every 4s while any item is generating so mobile never gets stuck
  useEffect(() => {
    const hasPending = history.some((h) => h.status === "generating");
    if (!hasPending || !forgeConnected) return;

    const timer = setInterval(async () => {
      const saved = await fetchSavedLaptopOutputs(forgeUrl);
      if (saved.length === 0) return;

      setHistory((prev) => {
        let changed = false;
        const usedUrls = new Set(
          prev.flatMap((p) => p.images.map((img) => img.url))
        );
        const next = prev.map((entry) => {
          if (entry.status !== "generating") return entry;
          const entryTime = new Date(entry.createdAt).getTime() - 5000;
          const match = saved.find(
            (s) =>
              new Date(s.createdAt).getTime() >= entryTime &&
              !usedUrls.has(s.images[0]?.url ?? "") &&
              s.prompt
                .toLowerCase()
                .includes(entry.prompt.slice(0, 32).toLowerCase())
          );
          if (!match) return entry;
          changed = true;
          if (match.images[0]?.url) usedUrls.add(match.images[0].url);
          return {
            ...entry,
            status: "completed" as const,
            images: match.images,
          };
        });
        return changed ? next : prev;
      });
    }, 4000);

    return () => clearInterval(timer);
  }, [history, forgeConnected, forgeUrl]);

  const scrollFeedToBottom = () => {
    requestAnimationFrame(() => {
      if (feedRef.current) {
        feedRef.current.scrollTo({
          top: feedRef.current.scrollHeight,
          behavior: "smooth",
        });
      }
    });
  };

  const handleForgeUrlChange = (nextUrl: string) => {
    setForgeUrl(nextUrl);
    setStoredForgeUrl(nextUrl);
  };

  const processQueue = useCallback(async () => {
    if (isProcessingRef.current) return;
    isProcessingRef.current = true;

    while (queueRef.current.length > 0) {
      const task = queueRef.current[0];
      const { id: taskId, snapshot, useForge, url } = task;
      let completedImages: {
        id: string;
        url: string;
        width: number;
        height: number;
        seed: number;
      }[] | null = null;

      if (useForge) {
        try {
          const result = await generateWithForge(url, snapshot);
          completedImages = result.images.map((imgUrl, idx) => ({
            id: `${taskId}-img-${idx}`,
            url: imgUrl,
            width: snapshot.width,
            height: snapshot.height,
            seed: result.seeds[idx] ?? 0,
          }));
        } catch (err) {
          console.error("Forge txt2img connection interrupted, waiting for disk output:", err);
          // Mobile browsers often drop long >60s HTTP requests; poll :7861/outputs until Forge finishes saving
          const startedAt = Date.now() - 10000;
          for (let attempt = 0; attempt < 45; attempt++) {
            await new Promise((r) => setTimeout(r, 4000));
            const saved = await fetchSavedLaptopOutputs(url);
            const match = saved.find(
              (s) =>
                new Date(s.createdAt).getTime() >= startedAt &&
                s.prompt.toLowerCase().includes(snapshot.prompt.slice(0, 32).toLowerCase())
            );
            if (match) {
              completedImages = match.images;
              break;
            }
          }
        }
      }

      if (!completedImages) {
        await new Promise((r) => setTimeout(r, 900));
        const baseSeed =
          snapshot.seed !== "-1" && !Number.isNaN(Number(snapshot.seed))
            ? Number(snapshot.seed)
            : Math.floor(100000 + Math.random() * 899999);

        completedImages = Array.from({ length: snapshot.quantity }).map(
          (_, idx) => {
            const imgSeed = baseSeed + idx;
            return {
              id: `${taskId}-img-${idx}`,
              url: pickGeneratedImageUrl(imgSeed),
              width: snapshot.width,
              height: snapshot.height,
              seed: imgSeed,
            };
          }
        );
      }

      setHistory((prev) =>
        prev.map((item) =>
          item.id === taskId
            ? { ...item, status: "completed", images: completedImages! }
            : item
        )
      );
      queueRef.current.shift();
      setActiveQueueCount(queueRef.current.length);
      scrollFeedToBottom();
    }

    isProcessingRef.current = false;
  }, []);

  const handleGenerate = () => {
    if (!settings.prompt.trim()) return;

    const cost = settings.freeCreation
      ? 0
      : settings.quantity * (settings.refiner ? 12 : 9);

    if (!forgeConnected && stamina < cost) {
      alert("Not enough stamina! Enable Free Creation or connect your laptop Forge server.");
      return;
    }

    const now = new Date();
    const { dateLabel, timestampLabel } = formatDateLabels(now);
    const modelMeta = AVAILABLE_MODELS.find((m) => m.name === settings.model);
    const modeTag =
      settings.mode === "Text to Image"
        ? "Txt2Img"
        : settings.mode === "Image to Image"
        ? "Img2Img"
        : "ControlNet";

    const newId = `gen-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const snapshot: GenerationSettings = {
      ...settings,
      prompt: settings.prompt.trim(),
      loras: settings.loras.map((l) => ({ ...l })),
    };

    const pendingEntry: GenerationEntry = {
      id: newId,
      createdAt: now.toISOString(),
      dateLabel,
      timestampLabel,
      modeTag,
      modelTag: forgeConnected ? "Forge" : (modelMeta?.tag ?? settings.tab),
      modelName: settings.model,
      prompt: snapshot.prompt,
      negativePrompt: snapshot.negativePrompt,
      width: snapshot.width,
      height: snapshot.height,
      steps: snapshot.steps,
      cfgScale: snapshot.cfgScale,
      sampler: snapshot.sampler,
      loras: snapshot.loras,
      refiner: snapshot.refiner,
      mode: snapshot.mode,
      tab: snapshot.tab,
      status: "generating",
      images: [],
    };

    if (!forgeConnected) {
      setStamina((s) => Math.max(0, s - cost));
    }
    setHistory((prev) => [...prev, pendingEntry]);
    setMobileView("channel");
    scrollFeedToBottom();

    queueRef.current.push({
      id: newId,
      snapshot,
      useForge: forgeConnected,
      url: forgeUrl,
    });
    setActiveQueueCount(queueRef.current.length);
    processQueue();
  };

  const handleReuseEntry = (entry: GenerationEntry) => {
    const loraRegex = /<lora:([^:>]+):([\d.]+)>/g;
    const parsedLoras: LoraItem[] = [];
    let match: RegExpExecArray | null;
    while ((match = loraRegex.exec(entry.prompt)) !== null) {
      const id = match[1].trim();
      const weight = Number(match[2]) || 0.8;
      const found = forgeLoras.find((l) => l.name === id);
      parsedLoras.push({ id, name: found?.alias || id, weight });
    }
    const cleanPrompt = entry.prompt.replace(loraRegex, "").replace(/\s{2,}/g, " ").trim();

    const matchedPreset = (
      Object.entries(SIZE_PRESETS).find(
        ([, dims]) => dims.width === entry.width && dims.height === entry.height
      )?.[0] as ImageSizePreset | undefined
    ) ?? "Customization";

    const matchedModel =
      forgeModels.find(
        (m) =>
          m.title === entry.modelName ||
          m.model_name === entry.modelName ||
          m.title.startsWith(entry.modelName)
      )?.title ?? entry.modelName;

    setSettings((prev) => ({
      ...prev,
      mode: entry.mode ?? prev.mode,
      tab: entry.tab ?? prev.tab,
      prompt: cleanPrompt || entry.prompt,
      negativePrompt: entry.negativePrompt ?? prev.negativePrompt,
      model: matchedModel,
      loras:
        entry.loras && entry.loras.length > 0
          ? entry.loras.map((l) => ({ ...l }))
          : parsedLoras,
      refiner: entry.refiner ?? prev.refiner,
      quantity: Math.max(1, entry.images.length || 1),
      sizePreset: matchedPreset,
      width: entry.width,
      height: entry.height,
      steps: entry.steps,
      cfgScale: entry.cfgScale,
      sampler: entry.sampler,
      seed: entry.images[0]?.seed ? String(entry.images[0].seed) : "-1",
    }));
    setMobileView("settings");
  };

  const handleDeleteEntry = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <main className="h-dvh w-full bg-[#0b0d14] flex overflow-hidden">
      <div
        className={`${
          mobileView === "settings" ? "flex" : "hidden"
        } lg:flex flex-col w-full lg:w-[430px] xl:w-[460px] shrink-0 h-full border-r border-white/10`}
      >
        <SettingsPanel
          settings={settings}
          onChange={setSettings}
          onGenerate={handleGenerate}
          onReset={() => setSettings(DEFAULT_SETTINGS)}
          onOpenHistory={() => {
            setMobileView("channel");
            scrollFeedToBottom();
          }}
          onBackHome={() => router.push("/")}
          stamina={stamina}
          activeQueueCount={activeQueueCount}
          forgeUrl={forgeUrl}
          onForgeUrlChange={handleForgeUrlChange}
          forgeConnected={forgeConnected}
          forgeChecking={forgeChecking}
          onRefreshForge={() => checkForge(forgeUrl)}
          forgeModels={forgeModels}
          forgeLoras={forgeLoras}
        />
      </div>

      <div
        className={`${
          mobileView === "channel" ? "flex" : "hidden"
        } lg:flex flex-col flex-1 min-w-0 h-full`}
      >
        <PrivateChannelFeed
          entries={history}
          onBackToSettings={() => setMobileView("settings")}
          onReuseEntry={handleReuseEntry}
          onDeleteEntry={handleDeleteEntry}
          feedRef={feedRef}
        />
      </div>
    </main>
  );
}

export default function CreateLegacyPage() {
  return (
    <Suspense
      fallback={
        <div className="h-dvh w-full bg-[#0b0d14] flex items-center justify-center text-slate-400 text-sm">
          Loading Legacy Studio...
        </div>
      }
    >
      <LegacyStudioInner />
    </Suspense>
  );
}
