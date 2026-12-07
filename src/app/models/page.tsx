"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ChevronLeft,
  X,
  Cpu,
  Sparkles,
  Save,
  Copy,
  Check,
  Paintbrush,
  Home,
  Compass,
  Plus,
  Layers,
  Crown,
} from "lucide-react";
import {
  ForgeLoraItem,
  ForgeModelItem,
  fetchCharacterPrompts,
  fetchForgeStatus,
  getStoredForgeUrl,
  saveCharacterPrompt,
} from "@/lib/forge-api";
import { AVAILABLE_LORAS, assetUrl } from "@/lib/mock-data";

interface ModelCharacterCard {
  id: string;
  name: string;
  filename: string;
  previewUrl: string;
}

const STORAGE_KEY_CHAR_PROMPTS = "seaart_character_prompts_v1";

export default function ModelsPage() {
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<
    "All" | "LoRAs" | "Checkpoints" | "Has Prompt"
  >("All");

  const [forgeUrl, setForgeUrl] = useState("");
  const [laptopConnected, setLaptopConnected] = useState(false);
  const [laptopModels, setLaptopModels] = useState<ForgeModelItem[]>([]);
  const [laptopLoras, setLaptopLoras] = useState<ForgeLoraItem[]>([]);
  const [charPrompts, setCharPrompts] = useState<Record<string, string>>({});

  const [selectedChar, setSelectedChar] = useState<ModelCharacterCard | null>(
    null
  );
  const [charPromptDraft, setCharPromptDraft] = useState("");
  const [savingCharPrompt, setSavingCharPrompt] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [copiedChar, setCopiedChar] = useState(false);

  useEffect(() => {
    const url = getStoredForgeUrl();
    setForgeUrl(url);

    try {
      const cached = localStorage.getItem(STORAGE_KEY_CHAR_PROMPTS);
      if (cached) setCharPrompts(JSON.parse(cached));
    } catch {
      // ignore
    }

    Promise.all([fetchForgeStatus(url), fetchCharacterPrompts(url)]).then(
      ([status, remotePrompts]) => {
        setLaptopConnected(status.connected);
        setLaptopModels(status.models);
        setLaptopLoras(status.loras);
        if (Object.keys(remotePrompts).length > 0) {
          setCharPrompts((prev) => {
            const merged = { ...prev, ...remotePrompts };
            try {
              localStorage.setItem(
                STORAGE_KEY_CHAR_PROMPTS,
                JSON.stringify(merged)
              );
            } catch {
              // ignore
            }
            return merged;
          });
        }
      }
    );
  }, []);

  const checkpoints =
    laptopModels.length > 0
      ? laptopModels.map((m) => m.title)
      : ["NL_Illustrious.safetensors"];

  const characterCards: ModelCharacterCard[] =
    laptopLoras.length > 0
      ? laptopLoras.map((l, idx) => ({
          id: l.name,
          name: l.alias || l.name,
          filename: l.filename || l.name,
          previewUrl:
            l.previewUrl || assetUrl(`/images/model-${(idx % 6) + 1}.jpg`),
        }))
      : AVAILABLE_LORAS.map((l) => ({
          id: l.id,
          name: l.name,
          filename: l.id,
          previewUrl: l.previewUrl,
        }));

  const q = searchQuery.trim().toLowerCase();

  const filteredCheckpoints = checkpoints.filter(
    (c) =>
      (filterTab === "All" || filterTab === "Checkpoints") &&
      (!q || c.toLowerCase().includes(q))
  );

  const filteredLoras = characterCards.filter((card) => {
    if (filterTab === "Checkpoints") return false;
    if (filterTab === "Has Prompt" && !charPrompts[card.id]?.trim()) {
      return false;
    }
    if (!q) return true;
    const savedPrompt = (charPrompts[card.id] ?? "").toLowerCase();
    return (
      card.name.toLowerCase().includes(q) ||
      card.id.toLowerCase().includes(q) ||
      card.filename.toLowerCase().includes(q) ||
      savedPrompt.includes(q)
    );
  });

  const openCharacterModal = (card: ModelCharacterCard) => {
    setSelectedChar(card);
    setCharPromptDraft(charPrompts[card.id] ?? "");
    setSavedBanner(false);
    setCopiedChar(false);
  };

  const handleSaveCharacterPrompt = async () => {
    if (!selectedChar) return;
    setSavingCharPrompt(true);
    const trimmed = charPromptDraft.trim();

    setCharPrompts((prev) => {
      const next = { ...prev };
      if (trimmed) next[selectedChar.id] = trimmed;
      else delete next[selectedChar.id];
      try {
        localStorage.setItem(STORAGE_KEY_CHAR_PROMPTS, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    if (forgeUrl) {
      await saveCharacterPrompt(forgeUrl, selectedChar.id, trimmed);
    }

    setSavingCharPrompt(false);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2000);
  };

  const goToCreate = (prompt?: string, model?: string) => {
    const params = new URLSearchParams();
    if (prompt && prompt.trim()) params.set("prompt", prompt.trim());
    if (model) params.set("model", model);
    const qs = params.toString();
    router.push(qs ? `/create?${qs}` : "/create");
  };

  return (
    <div className="min-h-dvh bg-[#0d0e12] text-slate-100 pb-24 md:pb-10">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 h-14 bg-[#0d0e12]/90 backdrop-blur-xl border-b border-white/[0.06] px-3 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="p-1.5 -ml-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 transition"
            title="Back to Home"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <span className="font-bold text-sm sm:text-base text-white">
            Models & LoRAs
          </span>
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
              laptopConnected
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-slate-800/80 border-white/10 text-slate-400"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                laptopConnected ? "bg-emerald-400" : "bg-slate-500"
              }`}
            />
            <span>{laptopConnected ? "Laptop Live" : "Offline"}</span>
          </span>
        </div>

        <Link
          href="/create"
          className="h-8 px-3.5 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#a855f7] hover:brightness-110 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-violet-600/25 transition"
        >
          <Paintbrush className="w-3.5 h-3.5" />
          <span>Create</span>
        </Link>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 pt-5 space-y-6">
        {/* Search & Filter Controls */}
        <div className="space-y-3">
          <div className="relative flex items-center w-full h-11 rounded-2xl bg-[#181920] border border-white/10 focus-within:border-violet-500/60 px-3.5 gap-2.5">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search checkpoints, LoRAs, folders, or saved character prompts..."
              className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(["All", "LoRAs", "Checkpoints", "Has Prompt"] as const).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterTab(tab)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                    filterTab === tab
                      ? "bg-white text-slate-950 font-semibold"
                      : "bg-[#1c1d24] text-slate-300 hover:bg-[#252630] hover:text-white"
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>
        </div>

        {/* Checkpoints Section */}
        {filteredCheckpoints.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="text-sm font-bold text-slate-300 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>Checkpoints ({filteredCheckpoints.length})</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {filteredCheckpoints.map((ckpt) => (
                <button
                  key={ckpt}
                  type="button"
                  onClick={() => goToCreate(undefined, ckpt)}
                  className="px-3.5 py-2 rounded-xl bg-[#181920] hover:bg-[#222430] border border-cyan-500/30 text-xs font-medium text-cyan-300 transition cursor-pointer"
                >
                  {ckpt}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* LoRAs / Characters Grid */}
        {filterTab !== "Checkpoints" && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-300">
                LoRAs & Characters ({filteredLoras.length})
              </h2>
              <span className="text-xs text-slate-500">
                Tap any card to view or add character prompts
              </span>
            </div>

            {filteredLoras.length === 0 ? (
              <div className="rounded-2xl bg-[#181920] border border-white/10 p-10 text-center text-sm text-slate-400">
                No models or LoRAs match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {filteredLoras.map((card) => {
                  const hasPrompt = Boolean(charPrompts[card.id]?.trim());
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => openCharacterModal(card)}
                      className="group flex flex-col rounded-2xl overflow-hidden bg-[#181920] border border-white/10 hover:border-violet-400/70 text-left transition cursor-pointer"
                    >
                      <div className="relative w-full aspect-[3/4] overflow-hidden bg-[#111218]">
                        <img
                          src={card.previewUrl}
                          alt={card.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute top-2 left-2">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full backdrop-blur-md border ${
                              hasPrompt
                                ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
                                : "bg-black/60 border-white/15 text-slate-200"
                            }`}
                          >
                            {hasPrompt ? "Prompt Saved" : "+ Add Prompt"}
                          </span>
                        </div>
                      </div>
                      <div className="px-2.5 py-2 border-t border-white/5 bg-[#181920]">
                        <div className="text-xs font-semibold text-white truncate">
                          {card.name}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#0d0e12]/95 backdrop-blur-xl border-t border-white/10 px-4 flex items-center justify-around">
        <Link
          href="/"
          className="flex flex-col items-center gap-0.5 text-slate-400 hover:text-white text-[10px] font-medium"
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </Link>
        <Link
          href="/models"
          className="flex flex-col items-center gap-0.5 text-violet-400 text-[10px] font-medium"
        >
          <Compass className="w-5 h-5" />
          <span>Models</span>
        </Link>
        <Link
          href="/create"
          className="-mt-4 w-12 h-12 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#06b6d4] flex items-center justify-center text-white shadow-lg shadow-violet-600/40"
          aria-label="Create in Legacy Mode"
        >
          <Plus className="w-6 h-6" />
        </Link>
        <Link
          href="/create"
          className="flex flex-col items-center gap-0.5 text-slate-400 hover:text-white text-[10px] font-medium"
        >
          <Layers className="w-5 h-5" />
          <span>Legacy</span>
        </Link>
        <Link
          href="/#explore"
          className="flex flex-col items-center gap-0.5 text-slate-400 hover:text-white text-[10px] font-medium"
        >
          <Crown className="w-5 h-5" />
          <span>Explore</span>
        </Link>
      </nav>

      {/* Character Prompt View / Add Modal */}
      {selectedChar && (
        <div
          onClick={() => setSelectedChar(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90dvh] rounded-2xl bg-[#181920] border border-white/10 overflow-hidden shadow-2xl grid grid-cols-1 sm:grid-cols-2"
          >
            <div className="bg-black flex items-center justify-center max-h-[38vh] sm:max-h-[75vh]">
              <img
                src={selectedChar.previewUrl}
                alt={selectedChar.name}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="p-4 sm:p-5 flex flex-col justify-between gap-3 overflow-y-auto">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-white truncate">
                      {selectedChar.name}
                    </h3>
                    <div className="text-[11px] font-mono text-purple-300 mt-0.5 truncate">
                      {`<lora:${selectedChar.id}:0.80>`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedChar(null)}
                    className="p-1 text-slate-400 hover:text-white shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                      Character Prompt
                    </label>
                    {savedBanner && (
                      <span className="text-[11px] text-emerald-400 font-medium">
                        Saved!
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={5}
                    value={charPromptDraft}
                    onChange={(e) => setCharPromptDraft(e.target.value)}
                    placeholder="No character prompt saved yet. Add trigger words, outfit, hair, or style tags here..."
                    className="w-full rounded-xl bg-[#111218] border border-white/10 focus:border-violet-500/60 p-3 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 resize-none focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={savingCharPrompt}
                    onClick={handleSaveCharacterPrompt}
                    className="flex-1 h-9 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingCharPrompt ? "Saving..." : "Save Prompt"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const full = `${charPromptDraft.trim()} <lora:${selectedChar.id}:0.80>`.trim();
                      try {
                        await navigator.clipboard.writeText(full);
                        setCopiedChar(true);
                        setTimeout(() => setCopiedChar(false), 1500);
                      } catch {
                        // ignore
                      }
                    }}
                    className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedChar ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedChar ? "Copied" : "Copy"}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const combined = `${charPromptDraft.trim()} <lora:${selectedChar.id}:0.80>`.trim();
                    goToCreate(combined);
                  }}
                  className="w-full h-10 rounded-xl bg-gradient-to-r from-[#3888f7] to-[#1ed4ea] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-500/20 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Open in Legacy Studio</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
