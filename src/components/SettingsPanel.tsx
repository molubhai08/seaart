"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Dices,
  Box,
  Settings,
  SlidersHorizontal,
  Plus,
  X,
  History,
  RotateCcw,
  Zap,
  Check,
  Server,
  RefreshCw,
} from "lucide-react";
import {
  GenerationMode,
  GenerationSettings,
  ImageSizePreset,
  StudioTab,
} from "@/lib/legacy-types";
import {
  AVAILABLE_LORAS,
  AVAILABLE_MODELS,
  RANDOM_PROMPTS,
  SAMPLERS,
  SIZE_PRESETS,
  assetUrl,
} from "@/lib/mock-data";
import { ForgeLoraItem, ForgeModelItem } from "@/lib/forge-api";

interface SettingsPanelProps {
  settings: GenerationSettings;
  onChange: (next: GenerationSettings) => void;
  onGenerate: () => void;
  onReset: () => void;
  onOpenHistory: () => void;
  onBackHome?: () => void;
  stamina: number;
  activeQueueCount: number;
  forgeUrl: string;
  onForgeUrlChange: (url: string) => void;
  forgeConnected: boolean;
  forgeChecking: boolean;
  onRefreshForge: () => void;
  forgeModels: ForgeModelItem[];
  forgeLoras: ForgeLoraItem[];
}

const TABS: { id: StudioTab; hot?: boolean }[] = [
  { id: "Default" },
  { id: "SDXL" },
  { id: "Video Generation" },
  { id: "Studio", hot: true },
];

const MODES: GenerationMode[] = ["Text to Image", "Image to Image", "ControlNet"];

export default function SettingsPanel({
  settings,
  onChange,
  onGenerate,
  onReset,
  onOpenHistory,
  onBackHome,
  stamina,
  activeQueueCount,
  forgeUrl,
  onForgeUrlChange,
  forgeConnected,
  forgeChecking,
  onRefreshForge,
  forgeModels,
  forgeLoras,
}: SettingsPanelProps) {
  const [generalOpen, setGeneralOpen] = useState(true);
  const [basicOpen, setBasicOpen] = useState(true);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [loraPickerOpen, setLoraPickerOpen] = useState(false);
  const [loraSearch, setLoraSearch] = useState("");
  const [serverOpen, setServerOpen] = useState(false);
  const [randomIdx, setRandomIdx] = useState(0);

  const modelChoices =
    forgeModels.length > 0
      ? forgeModels.map((m) => ({
          name: m.title,
          tag: "Forge" as const,
          desc: m.model_name,
        }))
      : AVAILABLE_MODELS;

  const loraChoices =
    forgeLoras.length > 0
      ? forgeLoras.map((l, idx) => {
          return {
            id: l.name,
            name: l.alias || l.name,
            filename: l.filename || l.name,
            previewUrl:
              l.previewUrl || assetUrl(`/images/model-${(idx % 6) + 1}.jpg`),
          };
        })
      : AVAILABLE_LORAS.map((l) => ({ ...l, filename: l.id }));

  const staminaCost = settings.freeCreation
    ? 0
    : settings.quantity * (settings.refiner ? 12 : 9);

  const handleRandomPrompt = () => {
    const nextIdx = (randomIdx + 1) % RANDOM_PROMPTS.length;
    setRandomIdx(nextIdx);
    onChange({ ...settings, prompt: RANDOM_PROMPTS[nextIdx] });
  };

  const handleSizePresetChange = (preset: ImageSizePreset) => {
    if (preset === "Customization") {
      onChange({ ...settings, sizePreset: preset });
      return;
    }
    const dims = SIZE_PRESETS[preset];
    if (dims) {
      onChange({
        ...settings,
        sizePreset: preset,
        width: dims.width,
        height: dims.height,
      });
    }
  };

  const toggleLora = (id: string, name: string) => {
    const exists = settings.loras.some((l) => l.id === id);
    if (exists) {
      onChange({
        ...settings,
        loras: settings.loras.filter((l) => l.id !== id),
      });
    } else {
      onChange({
        ...settings,
        loras: [...settings.loras, { id, name, weight: 0.8 }],
      });
    }
  };

  const widthPct = ((settings.width - 512) / (1536 - 512)) * 100;
  const heightPct = ((settings.height - 512) / (1536 - 512)) * 100;

  return (
    <div className="flex flex-col h-full bg-[#0b0d14] text-slate-100 select-none">
      {/* Top Header */}
      <header className="relative flex items-center justify-between px-4 h-12 shrink-0 border-b border-white/5 bg-[#0b0d14]">
        <button
          type="button"
          onClick={onBackHome ?? onOpenHistory}
          title={onBackHome ? "Back to Home" : "View Private Channel"}
          className="p-1.5 -ml-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 transition"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Centered Mode Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setModeMenuOpen((v) => !v)}
            className="flex items-center gap-1.5 text-[15px] font-semibold text-white hover:text-cyan-300 transition"
          >
            <span>{settings.mode}</span>
            <ChevronDown className="w-4 h-4 text-slate-400" />
          </button>

          {modeMenuOpen && (
            <div className="absolute left-1/2 -translate-x-1/2 top-9 z-40 w-48 rounded-xl bg-[#161b29] border border-white/10 shadow-2xl py-1.5">
              {MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    onChange({ ...settings, mode: m });
                    setModeMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left text-sm flex items-center justify-between hover:bg-white/5 text-slate-200"
                >
                  <span>{m}</span>
                  {settings.mode === m && (
                    <Check className="w-4 h-4 text-cyan-400" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Stamina & Forge Status Pill */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setServerOpen((v) => !v)}
            title="Laptop Forge Server Connection"
            className={`flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-full border transition ${
              forgeConnected
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-slate-800/70 border-white/10 text-slate-400 hover:text-slate-200"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                forgeConnected ? "bg-emerald-400" : "bg-slate-500"
              }`}
            />
            <span>{forgeConnected ? "Laptop Live" : "Local"}</span>
          </button>

          <div className="flex items-center gap-1 text-xs font-medium text-cyan-300 bg-[#131929] border border-cyan-500/20 px-2.5 py-1 rounded-full">
            <Zap className="w-3.5 h-3.5 fill-cyan-400 text-cyan-400" />
            <span>{stamina}</span>
          </div>
        </div>
      </header>

      {/* Expandable Forge Server Bar */}
      {serverOpen && (
        <div className="px-3.5 py-2.5 bg-[#121623] border-b border-white/10 space-y-2 shrink-0">
          <div className="flex items-center justify-between text-[11px] text-slate-300">
            <span className="flex items-center gap-1.5 font-medium">
              <Server className="w-3.5 h-3.5 text-cyan-400" />
              Laptop Forge Server
            </span>
            <span className={forgeConnected ? "text-emerald-400" : "text-amber-400"}>
              {forgeConnected ? "Connected" : "Offline (using local preview)"}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={forgeUrl}
              onChange={(e) => onForgeUrlChange(e.target.value)}
              placeholder="http://192.168.29.133:7860"
              className="flex-1 h-8 px-2.5 rounded-lg bg-[#0b0d14] border border-white/10 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-500/50"
            />
            <button
              type="button"
              onClick={onRefreshForge}
              disabled={forgeChecking}
              className="h-8 px-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-xs font-medium text-white flex items-center gap-1"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${forgeChecking ? "animate-spin" : ""}`}
              />
              <span>Connect</span>
            </button>
          </div>
        </div>
      )}

      {/* Mode Sub-tabs */}
      <div className="flex items-center gap-5 px-4 border-b border-white/5 overflow-x-auto shrink-0 bg-[#0b0d14]">
        {TABS.map((t) => {
          const active = settings.tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange({ ...settings, tab: t.id })}
              className={`relative py-2.5 text-[13px] font-medium whitespace-nowrap transition ${
                active ? "text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>{t.id}</span>
              {t.hot && (
                <span className="ml-1 -top-1.5 relative inline-flex items-center px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-gradient-to-r from-rose-500 to-orange-500 text-white uppercase">
                  hot
                </span>
              )}
              {active && (
                <span className="absolute left-0 right-0 bottom-0 h-[2.5px] rounded-full bg-cyan-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Settings Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
        {/* Random Prompt Dice Pill */}
        <button
          type="button"
          onClick={handleRandomPrompt}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#0d2124] border border-[#1d6f63] hover:border-emerald-400/70 transition text-left group"
        >
          <Dices className="w-4 h-4 text-emerald-400 shrink-0 group-hover:rotate-12 transition-transform" />
          <span className="text-xs text-emerald-300/90 truncate">
            {RANDOM_PROMPTS[randomIdx]}
          </span>
        </button>

        {/* Prompt Textarea Box */}
        <div className="relative rounded-xl bg-[#161a27] border border-white/10 focus-within:border-cyan-500/50 transition p-3 pb-7">
          <textarea
            value={settings.prompt}
            maxLength={2000}
            onChange={(e) => onChange({ ...settings, prompt: e.target.value })}
            placeholder="Describe what you want to create..."
            rows={4}
            className="w-full bg-transparent text-[13.5px] leading-relaxed text-slate-100 placeholder:text-slate-500 resize-none focus:outline-none select-text"
          />
          <div className="absolute right-3 bottom-2 text-[11px] text-slate-400 font-mono">
            {settings.prompt.length}/2000
          </div>
        </div>

        {/* General Settings Card */}
        <section className="rounded-xl bg-[#131724] border border-white/5 overflow-hidden">
          <button
            type="button"
            onClick={() => setGeneralOpen((v) => !v)}
            className="w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.02] transition"
          >
            <div className="flex items-center gap-2">
              <Box className="w-4 h-4 text-purple-400" />
              <span className="text-[13.5px] font-semibold text-purple-400">
                General Settings
              </span>
            </div>
            <Settings className="w-4 h-4 text-slate-500" />
          </button>

          {generalOpen && (
            <div className="px-3 pb-3 space-y-2">
              {/* Free Creation VIP */}
              <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#1b2032]">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] text-slate-200">Free Creation</span>
                  <span className="text-[10px] font-extrabold italic px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-950 leading-none">
                    VIP
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.freeCreation}
                  onClick={() =>
                    onChange({ ...settings, freeCreation: !settings.freeCreation })
                  }
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                    settings.freeCreation ? "bg-cyan-500" : "bg-slate-600/80"
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      settings.freeCreation ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Model Selector */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setModelPickerOpen((v) => !v)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#1b2032] hover:bg-[#21273d] transition"
                >
                  <span className="text-[13px] text-slate-200">Model</span>
                  <div className="flex items-center gap-1.5 text-[13px] text-slate-300">
                    <span>{settings.model}</span>
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  </div>
                </button>

                {modelPickerOpen && (
                  <div className="mt-1.5 rounded-lg bg-[#1a1f30] border border-white/10 p-1.5 space-y-1 max-h-56 overflow-y-auto">
                    {modelChoices.map((m) => (
                      <button
                        key={m.name}
                        type="button"
                        onClick={() => {
                          onChange({ ...settings, model: m.name });
                          setModelPickerOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-left transition ${
                          settings.model === m.name
                            ? "bg-blue-600/25 border border-blue-500/40"
                            : "hover:bg-white/5"
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="text-xs font-semibold text-white truncate">
                            {m.name}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {m.desc}
                          </div>
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-600/30 text-blue-300 font-medium shrink-0">
                          {m.tag}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* LoRA */}
              <div>
                <button
                  type="button"
                  onClick={() => setLoraPickerOpen((v) => !v)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#1b2032] hover:bg-[#21273d] transition"
                >
                  <span className="text-[13px] text-slate-200">LoRA</span>
                  <div className="flex items-center gap-2">
                    {settings.loras.length > 0 && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">
                        {settings.loras.length} active
                      </span>
                    )}
                    <Plus className="w-4 h-4 text-slate-400" />
                  </div>
                </button>

                {settings.loras.length > 0 && (
                  <div className="space-y-1.5 mt-2 px-1">
                    {settings.loras.map((l) => (
                      <div
                        key={l.id}
                        className="flex items-center justify-between gap-2 text-[11px] px-2.5 py-1.5 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-200"
                      >
                        <span className="truncate font-medium">{l.name}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="range"
                            min={0.1}
                            max={1.5}
                            step={0.05}
                            value={l.weight}
                            onChange={(e) =>
                              onChange({
                                ...settings,
                                loras: settings.loras.map((item) =>
                                  item.id === l.id
                                    ? { ...item, weight: Number(e.target.value) }
                                    : item
                                ),
                              })
                            }
                            className="w-16 accent-purple-400"
                          />
                          <span className="font-mono w-7 text-right">
                            {l.weight.toFixed(2)}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleLora(l.id, l.name)}
                            className="hover:text-white"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Refiner */}
              <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#1b2032]">
                <span className="text-[13px] text-slate-200">Refiner</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.refiner}
                  onClick={() =>
                    onChange({ ...settings, refiner: !settings.refiner })
                  }
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                    settings.refiner ? "bg-cyan-500" : "bg-slate-600/80"
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      settings.refiner ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Basic Settings Card */}
        <section className="rounded-xl bg-[#131724] border border-white/5 overflow-hidden">
          <button
            type="button"
            onClick={() => setBasicOpen((v) => !v)}
            className="w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.02] transition"
          >
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-blue-500" />
              <span className="text-[13.5px] font-semibold text-blue-500">
                Basic Settings
              </span>
            </div>
            {basicOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {basicOpen && (
            <div className="px-3 pb-3 space-y-2">
              {/* Image Quantity */}
              <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#1b2032]">
                <span className="text-[13px] text-slate-200">Image Quantity</span>
                <select
                  value={settings.quantity}
                  onChange={(e) =>
                    onChange({ ...settings, quantity: Number(e.target.value) })
                  }
                  className="bg-transparent text-[13px] text-slate-200 focus:outline-none cursor-pointer"
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n} className="bg-[#161b29] text-white">
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              {/* Image Size */}
              <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#1b2032]">
                <span className="text-[13px] text-slate-200">Image Size</span>
                <select
                  value={settings.sizePreset}
                  onChange={(e) =>
                    handleSizePresetChange(e.target.value as ImageSizePreset)
                  }
                  className="bg-transparent text-[13px] text-slate-300 focus:outline-none cursor-pointer text-right"
                >
                  <option value="Customization" className="bg-[#161b29]">
                    Customization
                  </option>
                  <option value="Portrait 2:3" className="bg-[#161b29]">
                    Portrait 2:3 (832×1216)
                  </option>
                  <option value="Portrait 4:5" className="bg-[#161b29]">
                    Portrait 4:5 (896×1120)
                  </option>
                  <option value="Fast 4:5" className="bg-[#161b29]">
                    Fast 4:5 (768×960)
                  </option>
                  <option value="Square 1:1" className="bg-[#161b29]">
                    Square 1:1
                  </option>
                  <option value="Vertical 9:16" className="bg-[#161b29]">
                    Vertical 9:16
                  </option>
                  <option value="Landscape 16:9" className="bg-[#161b29]">
                    Landscape 16:9
                  </option>
                </select>
              </div>

              {/* Width Slider */}
              <div className="px-3 py-2.5 rounded-lg bg-[#1b2032] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-slate-200">Width</span>
                  <input
                    type="number"
                    min={512}
                    max={1536}
                    step={8}
                    value={settings.width}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        sizePreset: "Customization",
                        width: Math.min(1536, Math.max(512, Number(e.target.value) || 512)),
                      })
                    }
                    className="w-24 text-center py-1 rounded bg-[#141826] border border-white/10 text-[13px] text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <input
                  type="range"
                  min={512}
                  max={1536}
                  step={8}
                  value={settings.width}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      sizePreset: "Customization",
                      width: Number(e.target.value),
                    })
                  }
                  style={{
                    background: `linear-gradient(to right, #3b82f6 ${widthPct}%, #2b3348 ${widthPct}%)`,
                  }}
                  className="w-full seaart-slider"
                />
              </div>

              {/* Height Slider */}
              <div className="px-3 py-2.5 rounded-lg bg-[#1b2032] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-slate-200">Height</span>
                  <input
                    type="number"
                    min={512}
                    max={1536}
                    step={8}
                    value={settings.height}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        sizePreset: "Customization",
                        height: Math.min(1536, Math.max(512, Number(e.target.value) || 512)),
                      })
                    }
                    className="w-24 text-center py-1 rounded bg-[#141826] border border-white/10 text-[13px] text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <input
                  type="range"
                  min={512}
                  max={1536}
                  step={8}
                  value={settings.height}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      sizePreset: "Customization",
                      height: Number(e.target.value),
                    })
                  }
                  style={{
                    background: `linear-gradient(to right, #3b82f6 ${heightPct}%, #2b3348 ${heightPct}%)`,
                  }}
                  className="w-full seaart-slider"
                />
              </div>
            </div>
          )}
        </section>

        {/* Advanced Config Card */}
        <section className="rounded-xl bg-[#131724] border border-white/5 overflow-hidden">
          <button
            type="button"
            onClick={() => setAdvancedOpen((v) => !v)}
            className="w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.02] transition"
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-emerald-500" />
              <span className="text-[13.5px] font-semibold text-emerald-500">
                Advanced Config
              </span>
            </div>
            {advancedOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {advancedOpen && (
            <div className="px-3 pb-3 space-y-2.5">
              {/* Negative Prompt */}
              <div className="p-2.5 rounded-lg bg-[#1b2032]">
                <div className="text-xs text-slate-400 mb-1.5">Negative Prompt</div>
                <textarea
                  value={settings.negativePrompt}
                  onChange={(e) =>
                    onChange({ ...settings, negativePrompt: e.target.value })
                  }
                  rows={2}
                  className="w-full bg-[#141826] rounded p-2 text-xs text-slate-200 border border-white/5 focus:outline-none focus:border-emerald-500/50 resize-none select-text"
                />
              </div>

              {/* Sampling Method */}
              <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#1b2032]">
                <span className="text-[13px] text-slate-200">Sampling Method</span>
                <select
                  value={settings.sampler}
                  onChange={(e) =>
                    onChange({ ...settings, sampler: e.target.value })
                  }
                  className="bg-transparent text-[13px] text-slate-300 focus:outline-none cursor-pointer text-right"
                >
                  {SAMPLERS.map((s) => (
                    <option key={s} value={s} className="bg-[#161b29]">
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Steps & CFG */}
              <div className="grid grid-cols-2 gap-2">
                <div className="px-3 py-2 rounded-lg bg-[#1b2032]">
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Steps</span>
                    <span className="font-mono">{settings.steps}</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={50}
                    value={settings.steps}
                    onChange={(e) =>
                      onChange({ ...settings, steps: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-500"
                  />
                </div>
                <div className="px-3 py-2 rounded-lg bg-[#1b2032]">
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>CFG Scale</span>
                    <span className="font-mono">{settings.cfgScale}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={15}
                    step={0.5}
                    value={settings.cfgScale}
                    onChange={(e) =>
                      onChange({ ...settings, cfgScale: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-500"
                  />
                </div>
              </div>

              {/* Seed */}
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#1b2032]">
                <span className="text-[13px] text-slate-200">Seed</span>
                <input
                  type="text"
                  value={settings.seed}
                  onChange={(e) => onChange({ ...settings, seed: e.target.value })}
                  className="w-28 text-right py-1 px-2 rounded bg-[#141826] border border-white/10 text-xs font-mono text-slate-200 focus:outline-none"
                />
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Sticky Bottom Action Bar */}
      <footer className="px-3.5 py-2.5 border-t border-white/5 bg-[#0b0d14] flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenHistory}
          title="Open Private Channel (History)"
          className="w-11 h-11 rounded-xl bg-[#1e2334] hover:bg-[#272d42] border border-white/5 flex items-center justify-center text-slate-300 hover:text-white transition shrink-0"
        >
          <History className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onReset}
          title="Reset Settings"
          className="w-11 h-11 rounded-xl bg-[#1e2334] hover:bg-[#272d42] border border-white/5 flex items-center justify-center text-slate-300 hover:text-white transition shrink-0"
        >
          <RotateCcw className="w-4.5 h-4.5" />
        </button>

        <button
          type="button"
          disabled={!settings.prompt.trim()}
          onClick={onGenerate}
          className="flex-1 h-11 rounded-xl bg-gradient-to-r from-[#3888f7] via-[#1ea8f7] to-[#1ed4ea] hover:brightness-110 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-[15px] flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-500/20 transition cursor-pointer"
        >
          <span>
            {activeQueueCount > 0 ? `Generate (Queue: ${activeQueueCount})` : "Generate"}
          </span>
          <Zap className="w-4 h-4 fill-white" />
          <span className="text-sm font-bold">{staminaCost}</span>
        </button>
      </footer>

      {/* LoRA Visual Picker Pop-Up Modal */}
      {loraPickerOpen && (
        <div
          onClick={() => setLoraPickerOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg h-[88dvh] max-h-[88dvh] rounded-2xl bg-[#131724] border border-white/10 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Modal Header (always pinned) */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0 bg-[#131724]">
              <div>
                <h3 className="text-sm font-bold text-white">Select LoRA</h3>
                <p className="text-[11px] text-slate-400">
                  Tap cards to stack multiple LoRAs ({settings.loras.length} active)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoraPickerOpen(false)}
                className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white shrink-0"
              >
                Done
              </button>
            </div>

            {/* Search Input */}
            <div className="px-3.5 py-2.5 border-b border-white/5 shrink-0">
              <input
                type="text"
                value={loraSearch}
                onChange={(e) => setLoraSearch(e.target.value)}
                placeholder="Search LoRAs..."
                className="w-full h-9 px-3 rounded-lg bg-[#1b2032] border border-white/10 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-purple-500/60"
              />
            </div>

            {/* Clickable Image Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {loraChoices
                  .filter((l) => {
                    const q = loraSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      l.name.toLowerCase().includes(q) ||
                      l.id.toLowerCase().includes(q) ||
                      l.filename.toLowerCase().includes(q)
                    );
                  })
                  .map((lora) => {
                    const active = settings.loras.some((l) => l.id === lora.id);
                    return (
                      <button
                        key={lora.id}
                        type="button"
                        onClick={() => toggleLora(lora.id, lora.name)}
                        className={`group flex flex-col rounded-xl overflow-hidden text-left border-2 bg-[#181d2e] transition cursor-pointer ${
                          active
                            ? "border-purple-500 shadow-lg shadow-purple-500/30"
                            : "border-white/10 hover:border-purple-400/50"
                        }`}
                      >
                        <div className="relative w-full aspect-[3/4] overflow-hidden bg-[#0f1320]">
                          <img
                            src={lora.previewUrl}
                            alt={lora.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div
                            className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center transition ${
                              active
                                ? "bg-purple-500 text-white shadow"
                                : "bg-black/55 border border-white/30 text-transparent"
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        </div>

                        <div className="px-2.5 py-2 bg-[#181d2e] border-t border-white/5">
                          <div className="text-[11.5px] font-semibold text-white line-clamp-2 leading-snug">
                            {lora.name}
                          </div>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
