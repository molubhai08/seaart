"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import SettingsPanel from "@/components/SettingsPanel";
import PrivateChannelFeed from "@/components/PrivateChannelFeed";
import { GenerationEntry, GenerationSettings } from "@/lib/legacy-types";
import {
  AVAILABLE_MODELS,
  DEFAULT_SETTINGS,
  INITIAL_HISTORY,
  createArtworkDataUrl,
} from "@/lib/mock-data";

const STORAGE_KEY_HISTORY = "seaart_legacy_history_v1";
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
  const [isGenerating, setIsGenerating] = useState(false);

  const feedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem(STORAGE_KEY_HISTORY);
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setHistory(parsed);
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
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(history));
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

  const handleGenerate = () => {
    if (!settings.prompt.trim() || isGenerating) return;

    const cost = settings.freeCreation
      ? 0
      : settings.quantity * (settings.refiner ? 12 : 9);

    if (stamina < cost) {
      alert("Not enough stamina! Enable Free Creation or wait for recharge.");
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

    const newId = `gen-${Date.now()}`;
    const pendingEntry: GenerationEntry = {
      id: newId,
      createdAt: now.toISOString(),
      dateLabel,
      timestampLabel,
      modeTag,
      modelTag: modelMeta?.tag ?? settings.tab,
      modelName: settings.model,
      prompt: settings.prompt.trim(),
      negativePrompt: settings.negativePrompt,
      width: settings.width,
      height: settings.height,
      steps: settings.steps,
      cfgScale: settings.cfgScale,
      sampler: settings.sampler,
      status: "generating",
      images: [],
    };

    setStamina((s) => Math.max(0, s - cost));
    setHistory((prev) => [...prev, pendingEntry]);
    setIsGenerating(true);
    setMobileView("channel");
    scrollFeedToBottom();

    setTimeout(() => {
      const baseSeed =
        settings.seed !== "-1" && !Number.isNaN(Number(settings.seed))
          ? Number(settings.seed)
          : Math.floor(100000 + Math.random() * 899999);

      const generatedImages = Array.from({ length: settings.quantity }).map(
        (_, idx) => {
          const imgSeed = baseSeed + idx;
          return {
            id: `${newId}-img-${idx}`,
            url: createArtworkDataUrl(
              settings.prompt.trim(),
              settings.width,
              settings.height,
              imgSeed,
              idx + (imgSeed % 5)
            ),
            width: settings.width,
            height: settings.height,
            seed: imgSeed,
          };
        }
      );

      setHistory((prev) =>
        prev.map((item) =>
          item.id === newId
            ? { ...item, status: "completed", images: generatedImages }
            : item
        )
      );
      setIsGenerating(false);
      scrollFeedToBottom();
    }, 1200);
  };

  const handleReuseEntry = (entry: GenerationEntry) => {
    setSettings((prev) => ({
      ...prev,
      prompt: entry.prompt,
      negativePrompt: entry.negativePrompt ?? prev.negativePrompt,
      model: entry.modelName,
      width: entry.width,
      height: entry.height,
      steps: entry.steps,
      cfgScale: entry.cfgScale,
      sampler: entry.sampler,
      sizePreset: "Customization",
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
          isGenerating={isGenerating}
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
