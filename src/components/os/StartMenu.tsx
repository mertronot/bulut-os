"use client";

import React, { useState } from "react";
import {
  LogOut,
  Maximize2,
  Minimize2,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import { APPS } from "@/apps/registry";
import {
  AppDefinition,
  formatBytes,
  MAX_DESKTOP_QUOTA,
  OsSettings,
  WallpaperId,
} from "@/lib/os-types";
import { WALLPAPERS } from "@/lib/wallpapers";
import { AppIcon } from "./AppIcon";
import { BulutLogo } from "./BulutLogo";

interface StartMenuProps {
  desktopCode: string;
  settings: OsSettings;
  usedBytes: number;
  isFullscreen: boolean;
  onOpenApp: (appId: string) => void;
  onUpdateSettings: (next: Partial<OsSettings>) => void;
  onToggleFullscreen: () => void;
  onLogout: () => void;
  onClose: () => void;
}

const CATEGORIES: ("Tümü" | AppDefinition["category"])[] = [
  "Tümü",
  "Sistem",
  "Dosya ve Belge",
  "Görsel",
  "Yardımcı",
  "Oyun",
];

export function StartMenu({
  desktopCode,
  settings,
  usedBytes,
  isFullscreen,
  onOpenApp,
  onUpdateSettings,
  onToggleFullscreen,
  onLogout,
  onClose,
}: StartMenuProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] =
    useState<"Tümü" | AppDefinition["category"]>("Tümü");
  const isDark = settings.theme === "dark";

  const filteredApps = APPS.filter((app) => {
    const matchesCat = category === "Tümü" || app.category === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      app.title.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.category.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const quotaPct = Math.min(
    100,
    Math.round((usedBytes / MAX_DESKTOP_QUOTA) * 100)
  );

  return (
    <div
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-x-0 top-7 bottom-16 z-50 flex flex-col items-center justify-center p-4 sm:p-6 bg-slate-950/30 backdrop-blur-2xl animate-os-menu"
    >
      {/* Liquid Glass Launchpad Overlay */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl max-h-full flex flex-col items-center gap-4 rounded-[28px] border backdrop-blur-3xl shadow-[0_32px_90px_rgba(0,0,0,0.45)] p-5 sm:p-6 ${
          isDark
            ? "bg-slate-900/68 border-white/22 text-white"
            : "bg-white/68 border-white/75 text-slate-900"
        }`}
      >
        {/* Top Session & Control Bar */}
        <div
          className={`w-full flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${
            isDark ? "border-white/15" : "border-black/10"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <BulutLogo size={26} />
            <div className="text-xs">
              <span className="font-bold">BulutOS Launchpad</span>
              <span className="mx-2 opacity-40">•</span>
              <span className="font-mono text-[#0A84FF] font-semibold">
                {desktopCode}
              </span>
              <span className="mx-2 opacity-40">•</span>
              <span className="opacity-75">
                {formatBytes(usedBytes)} / 20 MB (%{quotaPct})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ theme: isDark ? "light" : "dark" })
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium transition cursor-pointer ${
                isDark
                  ? "bg-white/12 hover:bg-white/20"
                  : "bg-white/65 hover:bg-white/90 border border-black/8"
              }`}
            >
              {isDark ? <Sun size={13} /> : <Moon size={13} />}
              {isDark ? "Açık Cam" : "Koyu Cam"}
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleFullscreen();
                onClose();
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium transition cursor-pointer ${
                isDark
                  ? "bg-white/12 hover:bg-white/20"
                  : "bg-white/65 hover:bg-white/90 border border-black/8"
              }`}
            >
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              {isFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran"}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium bg-rose-500/18 hover:bg-rose-500 text-rose-400 hover:text-white transition cursor-pointer"
            >
              <LogOut size={13} />
              Oturumu Kapat
            </button>

            <button
              type="button"
              onClick={onClose}
              title="Kapat"
              className={`p-1.5 rounded-full transition cursor-pointer ${
                isDark ? "bg-white/12 hover:bg-white/22" : "bg-black/8 hover:bg-black/15"
              }`}
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Spotlight-style Glass Search Bar */}
        <div
          className={`w-full max-w-md flex items-center gap-2.5 px-4 py-2.5 rounded-full border transition text-xs ${
            isDark
              ? "bg-slate-950/45 border-white/20 focus-within:border-[#0A84FF] text-white"
              : "bg-white/75 border-black/10 focus-within:border-[#007AFF] text-slate-900"
          }`}
        >
          <Search size={15} className="opacity-65" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Spotlight ile uygulama veya oyun ara..."
            className="flex-1 bg-transparent outline-none placeholder:opacity-55"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="opacity-60 hover:opacity-100 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                  active
                    ? "bg-[#007AFF] text-white shadow-sm"
                    : isDark
                    ? "bg-white/10 hover:bg-white/18 text-slate-200"
                    : "bg-black/6 hover:bg-black/12 text-slate-700"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Launchpad App Grid */}
        <div className="w-full flex-1 min-h-0 overflow-y-auto os-scroll py-2">
          {filteredApps.length === 0 ? (
            <div className="py-12 text-center text-xs opacity-65">
              Eşleşen uygulama bulunamadı.
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {filteredApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => {
                    onOpenApp(app.id);
                    onClose();
                  }}
                  title={app.description}
                  className={`group flex flex-col items-center gap-2 p-3 rounded-2xl transition cursor-pointer text-center ${
                    isDark ? "hover:bg-white/14" : "hover:bg-white/65"
                  }`}
                >
                  <div className="transition-transform group-hover:scale-110">
                    <AppIcon
                      iconKey={app.iconKey}
                      accentFrom={app.accentFrom}
                      accentTo={app.accentTo}
                      size="xl"
                    />
                  </div>
                  <span className="text-[11px] font-medium leading-tight line-clamp-2">
                    {app.title}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Wallpaper Picker Strip */}
        <div
          className={`w-full flex flex-wrap items-center justify-between gap-3 pt-3 border-t text-[11px] ${
            isDark ? "border-white/15" : "border-black/10"
          }`}
        >
          <span className="opacity-75 font-medium">Duvar Kağıdı</span>
          <div className="flex flex-wrap items-center gap-2">
            {WALLPAPERS.map((wp) => {
              const active = settings.wallpaper === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ wallpaper: wp.id as WallpaperId })
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition cursor-pointer ${
                    active
                      ? "border-[#007AFF] bg-[#007AFF]/20 font-semibold"
                      : isDark
                      ? "border-white/15 bg-white/8 hover:bg-white/15"
                      : "border-black/10 bg-white/50 hover:bg-white/85"
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/40"
                    style={{ background: wp.previewBg }}
                  />
                  <span>{wp.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
