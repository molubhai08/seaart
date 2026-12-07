"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ChevronDown,
  Crown,
  Sparkles,
  Plus,
  Heart,
  ThumbsUp,
  Play,
  Menu,
  X,
  Home,
  Compass,
  Layers,
  Wand2,
  ArrowRight,
  Star,
  Globe,
  Paintbrush,
  Copy,
  Check,
  Save,
  Cpu,
} from "lucide-react";
import {
  AI_TOOLS_SHOWCASE,
  COMMUNITY_CATEGORIES,
  COMMUNITY_POSTS,
  CommunityPost,
  SEARCH_SCOPES,
  TRENDING_MODELS,
} from "@/lib/home-data";
import {
  ForgeLoraItem,
  ForgeModelItem,
  fetchCharacterPrompts,
  fetchForgeStatus,
  getStoredForgeUrl,
  saveCharacterPrompt,
} from "@/lib/forge-api";
import { AVAILABLE_LORAS, assetUrl } from "@/lib/mock-data";

interface HomeCharacterCard {
  id: string;
  name: string;
  previewUrl: string;
}

const STORAGE_KEY_CHAR_PROMPTS = "seaart_character_prompts_v1";

export default function SeaArtHomePage() {
  const router = useRouter();

  const [searchScope, setSearchScope] = useState("All");
  const [scopeOpen, setScopeOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [heroTab, setHeroTab] = useState<"Create Image" | "Make Videos" | "Agent">(
    "Create Image"
  );
  const [heroPrompt, setHeroPrompt] = useState("");
  const [createTab, setCreateTab] = useState<"Image" | "Video" | "Model">("Image");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [selectedPost, setSelectedPost] = useState<CommunityPost | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiToolsMenuOpen, setAiToolsMenuOpen] = useState(false);
  const [showFloatingPrompt, setShowFloatingPrompt] = useState(false);
  const [floatingPrompt, setFloatingPrompt] = useState("");
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  // Live laptop models, LoRAs & character prompts
  const [forgeUrl, setForgeUrl] = useState("");
  const [laptopConnected, setLaptopConnected] = useState(false);
  const [laptopModels, setLaptopModels] = useState<ForgeModelItem[]>([]);
  const [laptopLoras, setLaptopLoras] = useState<ForgeLoraItem[]>([]);
  const [charPrompts, setCharPrompts] = useState<Record<string, string>>({});
  const [selectedChar, setSelectedChar] = useState<HomeCharacterCard | null>(null);
  const [charPromptDraft, setCharPromptDraft] = useState("");
  const [savingCharPrompt, setSavingCharPrompt] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [copiedChar, setCopiedChar] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowFloatingPrompt(window.scrollY > 420);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

  const characterCards: HomeCharacterCard[] =
    laptopLoras.length > 0
      ? laptopLoras.map((l, idx) => ({
          id: l.name,
          name: l.alias || l.name,
          previewUrl:
            l.previewUrl || assetUrl(`/images/model-${(idx % 6) + 1}.jpg`),
        }))
      : AVAILABLE_LORAS.map((l) => ({
          id: l.id,
          name: l.name,
          previewUrl: l.previewUrl,
        }));

  const openCharacterModal = (card: HomeCharacterCard) => {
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

  const toggleLike = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredPosts = COMMUNITY_POSTS.filter((p) => {
    const matchesCat = activeCategory === "All" || p.category === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.prompt.toLowerCase().includes(q) ||
      p.model.toLowerCase().includes(q) ||
      p.creator.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="min-h-dvh bg-[#0d0e12] text-slate-100 pb-20 md:pb-8">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 h-16 bg-[#0d0e12]/90 backdrop-blur-xl border-b border-white/[0.06] px-3 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Logo + Desktop Nav */}
        <div className="flex items-center gap-5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="md:hidden p-1.5 -ml-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/5"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 flex items-center justify-center shadow-md shadow-violet-500/20">
              <svg
                viewBox="0 0 24 24"
                className="w-4.5 h-4.5 text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path d="M12 3a9 9 0 1 0 9 9" strokeLinecap="round" />
                <path d="M12 7a5 5 0 1 0 5 5" strokeLinecap="round" />
              </svg>
            </div>
            <span className="font-bold tracking-wider text-sm sm:text-base text-white">
              SEAART.AI
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-[13.5px] font-medium text-slate-300">
            <a
              href="#explore"
              className="flex items-center gap-1 hover:text-white transition"
            >
              <span>Exploring</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </a>

            <div className="relative">
              <button
                type="button"
                onClick={() => setAiToolsMenuOpen((v) => !v)}
                className="flex items-center gap-1 hover:text-white transition"
              >
                <span>AI Tools</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
              {aiToolsMenuOpen && (
                <div
                  onMouseLeave={() => setAiToolsMenuOpen(false)}
                  className="absolute left-0 top-10 w-72 rounded-2xl bg-[#181920] border border-white/10 shadow-2xl p-3 space-y-1.5 z-50"
                >
                  {AI_TOOLS_SHOWCASE.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        setAiToolsMenuOpen(false);
                        goToCreate();
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/5 transition flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">
                          {tool.title}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {tool.desc}
                        </div>
                      </div>
                      {tool.badge && (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                            tool.badge === "HOT"
                              ? "bg-rose-500 text-white"
                              : "bg-emerald-500 text-slate-950"
                          }`}
                        >
                          {tool.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <a href="#explore" className="hover:text-white transition">
              Community
            </a>
            <Link href="/models" className="hover:text-white transition">
              Models
            </Link>
            <Link href="/create" className="hover:text-white transition">
              Legacy Mode
            </Link>
          </nav>
        </div>

        {/* Center: Scoped Search Bar (desktop/tablet) */}
        <div className="hidden lg:flex items-center flex-1 max-w-md mx-4">
          <div className="relative flex items-center w-full h-9 rounded-full bg-[#1c1d24] border border-white/10 focus-within:border-violet-500/50 px-1.5">
            <div className="relative">
              <button
                type="button"
                onClick={() => setScopeOpen((v) => !v)}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white border-r border-white/10"
              >
                <span>{searchScope}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>
              {scopeOpen && (
                <div className="absolute left-0 top-9 w-36 rounded-xl bg-[#181920] border border-white/10 shadow-2xl py-1 z-50">
                  {SEARCH_SCOPES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSearchScope(s);
                        setScopeOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs hover:bg-white/5 ${
                        searchScope === s ? "text-violet-400 font-semibold" : "text-slate-300"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search models, prompts, creators..."
              className="flex-1 bg-transparent px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 mr-2.5" />
          </div>
        </div>

        {/* Right: Create CTA + Pricing + Log In */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/create"
            className="h-9 px-3.5 sm:px-4 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#a855f7] hover:brightness-110 text-white text-xs sm:text-[13px] font-semibold flex items-center gap-1.5 shadow-lg shadow-violet-600/25 transition"
          >
            <Paintbrush className="w-3.5 h-3.5" />
            <span>Create</span>
          </Link>

          <button
            type="button"
            onClick={() => setLoginModalOpen(true)}
            className="hidden sm:flex h-9 px-3.5 rounded-full border border-amber-400/60 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-semibold items-center gap-1.5 transition"
          >
            <Crown className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>Pricing</span>
          </button>

          <button
            type="button"
            aria-label="Language"
            className="hidden sm:flex w-9 h-9 rounded-full hover:bg-white/5 items-center justify-center text-slate-300"
          >
            <Globe className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setLoginModalOpen(true)}
            className="h-9 px-3.5 rounded-full border border-violet-500/40 bg-[#1c1d24] hover:bg-[#252630] text-xs font-medium text-slate-100 transition"
          >
            Log In
          </button>
        </div>
      </header>

      {/* Mobile Search Bar */}
      <div className="lg:hidden px-3 pt-3">
        <div className="flex items-center w-full h-10 rounded-full bg-[#1c1d24] border border-white/10 px-3 gap-2">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search models, prompts, creators..."
            className="flex-1 bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Hero Section with Radial Violet Glow */}
      <section className="relative overflow-hidden pt-8 sm:pt-14 pb-10 px-3 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[380px] rounded-full bg-violet-600/20 blur-[120px]"
        />

        <div className="relative max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-300 text-[11px] font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            <span>GPT Image 2.6 & Legacy Mode SDXL Ready</span>
            <Link
              href="/create"
              className="underline text-cyan-300 hover:text-cyan-200 ml-1"
            >
              Open Legacy Studio →
            </Link>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
            All-in-One AI Creation Platform & Community
          </h1>

          {/* Hero Prompt Composer Box */}
          <div className="max-w-3xl mx-auto rounded-2xl bg-[#181920]/95 border border-white/10 shadow-2xl shadow-violet-950/30 p-3 sm:p-4 text-left">
            <div className="flex items-center gap-2 mb-3 overflow-x-auto">
              {(["Create Image", "Make Videos", "Agent"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setHeroTab(tab)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition flex items-center gap-1.5 ${
                    heroTab === tab
                      ? "bg-violet-600 text-white"
                      : "bg-[#22242d] text-slate-300 hover:text-white"
                  }`}
                >
                  <span>{tab}</span>
                  {tab === "Agent" && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-pink-500 text-white font-bold">
                      Beta
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex items-start gap-2.5 flex-1">
                <button
                  type="button"
                  onClick={() => goToCreate(heroPrompt)}
                  title="Upload Reference"
                  className="w-10 h-10 rounded-xl bg-[#22242d] hover:bg-[#2b2d38] border border-white/10 flex items-center justify-center text-slate-300 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <textarea
                  rows={2}
                  value={heroPrompt}
                  onChange={(e) => setHeroPrompt(e.target.value)}
                  placeholder="Describe your idea and launch directly in Legacy Mode..."
                  className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 resize-none focus:outline-none pt-1"
                />
              </div>

              <button
                type="button"
                onClick={() => goToCreate(heroPrompt)}
                className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#a855f7] hover:brightness-110 text-white text-sm font-semibold flex items-center justify-center gap-1.5 shrink-0 shadow-md shadow-violet-600/25 transition cursor-pointer"
              >
                <Wand2 className="w-4 h-4" />
                <span>Generate</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Available Models & Characters (Live from Laptop) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base sm:text-lg font-bold text-white">
              Available Models & Character Prompts
            </h2>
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
            href="/models"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#181920] hover:bg-[#222430] border border-white/10 text-xs font-medium text-violet-300 hover:text-white transition"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search All Models</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Checkpoints Strip */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="inline-flex items-center gap-1 text-xs text-slate-400 mr-1">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            Checkpoints:
          </span>
          {(laptopModels.length > 0
            ? laptopModels.map((m) => m.title)
            : ["NL_Illustrious.safetensors"]
          ).map((ckpt) => (
            <button
              key={ckpt}
              type="button"
              onClick={() => goToCreate(undefined, ckpt)}
              className="px-3 py-1 rounded-full bg-[#181920] hover:bg-[#222430] border border-cyan-500/30 text-xs font-medium text-cyan-300 transition cursor-pointer"
            >
              {ckpt}
            </button>
          ))}
        </div>

        {/* Clickable LoRA / Character Image Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {characterCards.map((card) => {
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
      </section>

      {/* Trending Models Carousel */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 py-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base sm:text-lg font-bold text-white">
            Trending Models
          </h2>
          <Link
            href="/create"
            className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1"
          >
            <span>Open Studio</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
          {TRENDING_MODELS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => goToCreate(undefined, m.name)}
              className="snap-start shrink-0 w-48 sm:w-56 h-36 relative rounded-2xl overflow-hidden border border-white/10 hover:border-violet-400/70 text-left transition group bg-[#181920]"
            >
              <img
                src={m.coverUrl}
                alt={m.name}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/25" />

              <div className="relative h-full p-3.5 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-md text-slate-100 border border-white/15">
                    {m.type}
                  </span>
                  {m.badge && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                        m.badge === "HOT"
                          ? "bg-rose-500 text-white"
                          : "bg-emerald-400 text-slate-950"
                      }`}
                    >
                      {m.badge}
                    </span>
                  )}
                </div>

                <div>
                  <div className="text-sm font-bold text-white group-hover:text-violet-200 truncate">
                    {m.name}
                  </div>
                  <div className="flex items-center justify-between mt-1 text-[11px] text-slate-200">
                    <span className="flex items-center gap-1 text-violet-300 font-medium">
                      <Star className="w-3 h-3 fill-violet-400 text-violet-400" />
                      {m.rating}
                    </span>
                    <span className="text-slate-300/90">{m.runs} runs</span>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* What Will You Create Today? */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 py-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-lg sm:text-xl font-bold text-white">
            What Will You Create Today?
          </h2>
          <div className="inline-flex p-1 rounded-full bg-[#181920] border border-white/10 self-start">
            {(["Image", "Video", "Model"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setCreateTab(t)}
                className={`px-4 py-1 rounded-full text-xs font-medium transition ${
                  createTab === t
                    ? "bg-violet-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {AI_TOOLS_SHOWCASE.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => goToCreate()}
              className="group relative h-40 rounded-2xl overflow-hidden bg-[#181920] border border-white/10 hover:border-violet-500/50 text-left transition"
            >
              <img
                src={tool.coverUrl}
                alt={tool.title}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d0e12]/95 via-[#0d0e12]/65 to-black/30" />

              <div className="relative h-full p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-md text-slate-100 border border-white/15">
                    APP | {tool.tag}
                  </span>
                  {tool.badge && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                        tool.badge === "HOT"
                          ? "bg-rose-500 text-white"
                          : "bg-emerald-400 text-slate-950"
                      }`}
                    >
                      {tool.badge}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">{tool.title}</h3>
                  <p className="text-xs text-slate-300/90 mt-1 line-clamp-2 leading-relaxed">
                    {tool.desc}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Explore Creations Masonry Gallery */}
      <section id="explore" className="max-w-7xl mx-auto px-3 sm:px-6 py-6">
        <div className="flex flex-col gap-3 mb-5">
          <h2 className="text-lg sm:text-2xl font-bold text-white">
            Explore Creations from the SeaArt Community
          </h2>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {COMMUNITY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  activeCategory === cat
                    ? "bg-white text-slate-950 font-semibold"
                    : "bg-[#1c1d24] text-slate-300 hover:bg-[#252630] hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Responsive Masonry Columns */}
        <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 space-y-3">
          {filteredPosts.map((post) => {
            const isLiked = !!likedIds[post.id];
            return (
              <div
                key={post.id}
                onClick={() => setSelectedPost(post)}
                className="break-inside-avoid group relative rounded-2xl overflow-hidden bg-[#181920] border border-white/[0.07] hover:border-violet-500/40 cursor-pointer transition"
              >
                <img
                  src={post.imageUrl}
                  alt={post.title}
                  className="w-full h-auto block transition-transform duration-300 group-hover:scale-[1.02]"
                />

                {/* Top Badges */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                  {post.isVideo ? (
                    <span className="w-7 h-7 rounded-full bg-black/55 backdrop-blur flex items-center justify-center text-white">
                      <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/55 backdrop-blur text-slate-200 border border-white/10">
                    {post.model}
                  </span>
                </div>

                {/* Bottom Metadata Overlay */}
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-full ${post.avatarBg} text-[10px] font-bold text-white flex items-center justify-center shrink-0`}
                    >
                      {post.creator[0]}
                    </span>
                    <span className="text-[11px] font-medium text-slate-100 truncate">
                      {post.creator}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-200 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => toggleLike(e, post.id)}
                      className="flex items-center gap-0.5 hover:text-rose-400 transition"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          isLiked ? "fill-rose-500 text-rose-500" : ""
                        }`}
                      />
                      <span>{post.likes + (isLiked ? 1 : 0)}</span>
                    </button>
                    <span className="hidden sm:flex items-center gap-0.5 text-slate-300">
                      <ThumbsUp className="w-3 h-3" />
                      <span>{post.views}</span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 py-10 mt-8 border-t border-white/[0.06] text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-300">SEAART.AI</span>
          <span>• Legacy Mode & Community UI</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/create" className="hover:text-slate-300">
            Legacy Studio
          </Link>
          <a href="#explore" className="hover:text-slate-300">
            Explore
          </a>
          <button
            type="button"
            onClick={() => setLoginModalOpen(true)}
            className="hover:text-slate-300"
          >
            Pricing
          </button>
        </div>
      </footer>

      {/* Scroll-Triggered Floating Prompt Bar (Desktop/Tablet) */}
      {showFloatingPrompt && (
        <div className="hidden md:flex fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              goToCreate(floatingPrompt);
            }}
            className="w-full flex items-center gap-2 h-12 px-4 rounded-full bg-[#181922]/95 backdrop-blur-xl border border-violet-500/40 shadow-2xl shadow-violet-600/30"
          >
            <input
              type="text"
              value={floatingPrompt}
              onChange={(e) => setFloatingPrompt(e.target.value)}
              placeholder="What do you want to create?"
              className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#a855f7] text-xs font-semibold text-white"
            >
              Generate
            </button>
          </form>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#0d0e12]/95 backdrop-blur-xl border-t border-white/10 px-4 flex items-center justify-around">
        <Link
          href="/"
          className="flex flex-col items-center gap-0.5 text-violet-400 text-[10px] font-medium"
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </Link>
        <Link
          href="/models"
          className="flex flex-col items-center gap-0.5 text-slate-400 hover:text-white text-[10px] font-medium"
        >
          <Search className="w-5 h-5" />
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
        <button
          type="button"
          onClick={() => setLoginModalOpen(true)}
          className="flex flex-col items-center gap-0.5 text-slate-400 hover:text-white text-[10px] font-medium"
        >
          <Crown className="w-5 h-5" />
          <span>VIP</span>
        </button>
      </nav>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm md:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 h-full bg-[#13151d] border-r border-white/10 p-5 flex flex-col justify-between"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="font-bold tracking-wider text-white">
                  SEAART.AI
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2 text-sm">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2.5 rounded-xl bg-white/5 text-white font-medium"
                >
                  Home & Explore
                </Link>
                <Link
                  href="/models"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2.5 rounded-xl hover:bg-white/5 text-violet-300 font-medium"
                >
                  Models & Search
                </Link>
                <Link
                  href="/create"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2.5 rounded-xl hover:bg-white/5 text-cyan-300 font-medium"
                >
                  Legacy Mode Studio
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setLoginModalOpen(true);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/5 text-amber-300 font-medium"
                >
                  SVIP Pricing
                </button>
              </div>
            </div>
            <div className="text-[11px] text-slate-500">
              SEAART.AI • AI Creation Studio
            </div>
          </div>
        </div>
      )}

      {/* Post Detail Modal */}
      {selectedPost && (
        <div
          onClick={() => setSelectedPost(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-[#181920] border border-white/10 overflow-hidden shadow-2xl grid grid-cols-1 sm:grid-cols-2"
          >
            <div className="bg-black flex items-center justify-center max-h-[55vh] sm:max-h-[75vh]">
              <img
                src={selectedPost.imageUrl}
                alt={selectedPost.title}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-7 h-7 rounded-full ${selectedPost.avatarBg} text-xs font-bold text-white flex items-center justify-center`}
                    >
                      {selectedPost.creator[0]}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {selectedPost.creator}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {selectedPost.model}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPost(null)}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                    Prompt
                  </div>
                  <p className="text-xs leading-relaxed text-slate-200 bg-[#111218] p-3 rounded-xl border border-white/5">
                    {selectedPost.prompt}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => goToCreate(selectedPost.prompt, selectedPost.model)}
                className="w-full h-10 rounded-xl bg-gradient-to-r from-[#3888f7] to-[#1ed4ea] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-500/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Open in Legacy Studio</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Character Prompt View / Add Modal (Home Page) */}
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

      {/* Demo Login / Pricing Modal */}
      {loginModalOpen && (
        <div
          onClick={() => setLoginModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#181920] border border-white/10 p-6 space-y-4 text-center"
          >
            <div className="w-11 h-11 rounded-full bg-violet-500/20 text-violet-400 flex items-center justify-center mx-auto">
              <Crown className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">
              Welcome to SeaArt.AI
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Sign in or jump straight into Legacy Studio with 180 free stamina
              credits ready to use.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="flex-1 h-10 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginModalOpen(false);
                  goToCreate();
                }}
                className="flex-1 h-10 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#a855f7] text-xs font-semibold text-white"
              >
                Go to Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
