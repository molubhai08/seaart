"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronDown,
  Filter,
  X,
  ArrowRight,
  Languages,
  Info,
  Copy,
  Check,
  Download,
  Sparkles,
  Trash2,
} from "lucide-react";
import { GenerationEntry, GeneratedImage } from "@/lib/legacy-types";

interface PrivateChannelFeedProps {
  entries: GenerationEntry[];
  onBackToSettings: () => void;
  onReuseEntry: (entry: GenerationEntry) => void;
  onDeleteEntry: (id: string) => void;
  feedRef?: React.RefObject<HTMLDivElement | null>;
}

export default function PrivateChannelFeed({
  entries,
  onBackToSettings,
  onReuseEntry,
  onDeleteEntry,
  feedRef,
}: PrivateChannelFeedProps) {
  const [showPromo, setShowPromo] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string>("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [infoOpenId, setInfoOpenId] = useState<string | null>(null);
  const [lightboxImg, setLightboxImg] = useState<GeneratedImage | null>(null);

  const filteredEntries = entries.filter((e) => {
    if (activeFilter === "All") return true;
    return e.modelTag === activeFilter || e.modeTag === activeFilter;
  });

  // Group entries by dateLabel while preserving order (oldest -> newest or newest -> oldest)
  // In the screenshot, older generations are above/scrollable; let's render chronological order
  // with auto-scroll to bottom on new generation.
  const grouped: { date: string; items: GenerationEntry[] }[] = [];
  for (const entry of filteredEntries) {
    const lastGroup = grouped[grouped.length - 1];
    if (lastGroup && lastGroup.date === entry.dateLabel) {
      lastGroup.items.push(entry);
    } else {
      grouped.push({ date: entry.dateLabel, items: [entry] });
    }
  }

  const handleCopyPrompt = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = (img: GeneratedImage) => {
    const a = document.createElement("a");
    a.href = img.url;
    a.download = `seaart-legacy-${img.seed}.jpg`;
    a.click();
  };

  return (
    <div className="flex flex-col h-full bg-[#0b0d14] text-slate-100">
      {/* Top Header */}
      <header className="flex items-center justify-between px-4 h-12 shrink-0 border-b border-white/5 bg-[#0b0d14]">
        <button
          type="button"
          onClick={onBackToSettings}
          title="Back to Text to Image Settings"
          className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 transition"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="hidden lg:block w-5" />

        <div className="flex items-center gap-1.5 text-[15px] font-semibold text-white">
          <span>Private Channel</span>
          <ChevronDown className="w-4 h-4 text-slate-400" />
        </div>

        <button
          type="button"
          onClick={() => setFilterOpen((v) => !v)}
          title="Filter Generations"
          className={`p-1.5 -mr-1.5 rounded-lg transition ${
            filterOpen || activeFilter !== "All"
              ? "text-cyan-400 bg-cyan-500/10"
              : "text-slate-300 hover:text-white hover:bg-white/5"
          }`}
        >
          <Filter className="w-4.5 h-4.5" />
        </button>
      </header>

      {/* Filter Pills Bar */}
      {filterOpen && (
        <div className="flex items-center gap-2 px-4 py-2 bg-[#111522] border-b border-white/5 shrink-0">
          {["All", "SDXL", "Default", "Flux", "Txt2Img"].map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveFilter(tag)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${
                activeFilter === tag
                  ? "bg-blue-600 text-white"
                  : "bg-[#1a2033] text-slate-300 hover:text-white"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {/* SVIP Promo Banner (matching screenshot) */}
      {showPromo && (
        <div className="relative flex items-center justify-center px-8 py-2 bg-gradient-to-r from-[#1a1610] via-[#2a2114] to-[#1a1610] border-b border-amber-500/15 shrink-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-amber-300/90">
            <span>SVIP Time-limited 20% Off Try It Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <button
            type="button"
            onClick={() => setShowPromo(false)}
            aria-label="Dismiss promo"
            className="absolute right-3 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Scrollable Generation Feed */}
      <div
        ref={feedRef}
        className="flex-1 overflow-y-auto px-4 py-3 space-y-5"
      >
        {grouped.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-16 text-slate-400">
            <Sparkles className="w-8 h-8 text-cyan-400/60 mb-2" />
            <p className="text-sm font-medium text-slate-300">
              No generations in Private Channel yet
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Configure your prompt & settings and click Generate.
            </p>
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.date} className="space-y-4">
              {/* Date Divider */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-white/10" />
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                  {group.date}
                </span>
                <div className="flex-1 h-px bg-white/10" />
              </div>

              {/* Bot Entries */}
              {group.items.map((entry) => (
                <article
                  key={entry.id}
                  className="space-y-2.5 pb-3 border-b border-white/[0.04] last:border-b-0"
                >
                  {/* SeaArt Bot Header Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {/* SeaArt Swirl Avatar */}
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-800 to-slate-950 border border-white/15 flex items-center justify-center shrink-0">
                        <svg
                          viewBox="0 0 24 24"
                          className="w-5 h-5 text-white"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M12 3a9 9 0 1 0 9 9" strokeLinecap="round" />
                          <path d="M12 7a5 5 0 1 0 5 5" strokeLinecap="round" />
                          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                        </svg>
                      </div>

                      <span className="text-[13.5px] font-semibold text-white truncate">
                        SeaArt Bot
                      </span>

                      <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#1d4ed8]/80 text-blue-100 shrink-0">
                        {entry.modeTag}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#1e3a8a]/90 text-blue-200 shrink-0">
                        {entry.modelTag}
                      </span>
                    </div>

                    {/* Right Action Icons */}
                    <div className="flex items-center gap-2 text-slate-400 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(entry.id, entry.prompt)}
                        title="Copy Prompt"
                        className="p-1 hover:text-white transition"
                      >
                        {copiedId === entry.id ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Languages className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setInfoOpenId((cur) => (cur === entry.id ? null : entry.id))
                        }
                        title="Generation Parameters"
                        className={`p-1 transition ${
                          infoOpenId === entry.id
                            ? "text-cyan-400"
                            : "hover:text-white"
                        }`}
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Timestamp + Prompt Block */}
                  <div className="pl-10 space-y-2">
                    <div className="text-[11px] text-slate-500 font-mono">
                      {entry.timestampLabel}
                    </div>

                    <p className="text-[13px] leading-relaxed text-slate-200 break-words select-text">
                      {entry.prompt}
                    </p>

                    {/* Expandable Parameters Info */}
                    {infoOpenId === entry.id && (
                      <div className="rounded-lg bg-[#141826] border border-white/10 p-2.5 text-[11px] text-slate-300 grid grid-cols-2 gap-x-4 gap-y-1">
                        <div>
                          <span className="text-slate-500">Model:</span>{" "}
                          {entry.modelName}
                        </div>
                        <div>
                          <span className="text-slate-500">Size:</span>{" "}
                          {entry.width}×{entry.height}
                        </div>
                        <div>
                          <span className="text-slate-500">Sampler:</span>{" "}
                          {entry.sampler}
                        </div>
                        <div>
                          <span className="text-slate-500">Steps / CFG:</span>{" "}
                          {entry.steps} / {entry.cfgScale}
                        </div>
                      </div>
                    )}

                    {/* Generated Image(s) Underneath Prompt */}
                    {entry.status === "generating" ? (
                      <div
                        style={{
                          aspectRatio: `${entry.width} / ${entry.height}`,
                        }}
                        className="w-full max-w-[300px] rounded-xl bg-[#161b29] border border-cyan-500/30 flex flex-col items-center justify-center gap-2.5 animate-pulse"
                      >
                        <div className="w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
                        <span className="text-xs text-cyan-300 font-medium">
                          Generating with {entry.modelName}...
                        </span>
                      </div>
                    ) : (
                      <div
                        className={`grid gap-2 ${
                          entry.images.length > 1
                            ? "grid-cols-2 max-w-[440px]"
                            : "grid-cols-1 max-w-[300px]"
                        }`}
                      >
                        {entry.images.map((img) => (
                          <div
                            key={img.id}
                            style={{
                              aspectRatio: `${img.width} / ${img.height}`,
                            }}
                            className="group relative rounded-xl overflow-hidden bg-[#161b29] border border-white/10"
                          >
                            <img
                              src={img.thumbUrl || img.url}
                              alt={entry.prompt}
                              loading="lazy"
                              decoding="async"
                              onClick={() => setLightboxImg(img)}
                              className="w-full h-full object-cover block cursor-zoom-in transition-transform duration-300 group-hover:scale-[1.02]"
                            />
                            <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between">
                              <span className="text-[10px] font-mono text-slate-300">
                                Seed: {img.seed}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDownload(img)}
                                title="Download Image"
                                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Quick Reuse / Copy / Delete Row */}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onReuseEntry(entry)}
                        className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-md bg-[#161b29] hover:bg-[#1e2538] text-cyan-300 border border-white/5 transition"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Reuse</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(entry.id, entry.prompt)}
                        className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-md bg-[#161b29] hover:bg-[#1e2538] text-slate-300 border border-white/5 transition"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedId === entry.id ? "Copied" : "Copy"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        title="Delete"
                        className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-md bg-[#161b29] hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-white/5 transition"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ))
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl max-h-[90vh] flex flex-col items-center gap-3"
          >
            <img
              src={lightboxImg.url}
              alt="Preview"
              className="max-h-[80vh] w-auto rounded-xl border border-white/15 shadow-2xl"
            />
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-slate-300">
                {lightboxImg.width}×{lightboxImg.height} • Seed {lightboxImg.seed}
              </span>
              <button
                type="button"
                onClick={() => handleDownload(lightboxImg)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={() => setLightboxImg(null)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
