"use client";

import React from "react";
import {
  Activity,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Moon,
  RefreshCw,
  Sun,
} from "lucide-react";
import { OsSettings, WallpaperId } from "@/lib/os-types";
import { WALLPAPERS } from "@/lib/wallpapers";

interface ContextMenuProps {
  x: number;
  y: number;
  settings: OsSettings;
  isFullscreen: boolean;
  onUpdateSettings: (next: Partial<OsSettings>) => void;
  onNewDesktopFolder: () => void;
  onRefreshDesktop: () => void;
  onOpenApp: (appId: string) => void;
  onToggleFullscreen: () => void;
  onClose: () => void;
}

export function ContextMenu({
  x,
  y,
  settings,
  isFullscreen,
  onUpdateSettings,
  onNewDesktopFolder,
  onRefreshDesktop,
  onOpenApp,
  onToggleFullscreen,
  onClose,
}: ContextMenuProps) {
  const isDark = settings.theme === "dark";
  const clampedX = Math.min(
    x,
    (typeof window !== "undefined" ? window.innerWidth : 1280) - 240
  );
  const clampedY = Math.min(
    y,
    (typeof window !== "undefined" ? window.innerHeight : 720) - 330
  );

  return (
    <div
      style={{ left: Math.max(8, clampedX), top: Math.max(36, clampedY) }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className={`fixed z-50 w-56 rounded-2xl border shadow-2xl backdrop-blur-2xl p-1.5 text-xs animate-os-menu ${
        isDark
          ? "bg-slate-900/75 border-white/22 text-slate-100"
          : "bg-white/78 border-white/80 text-slate-900"
      }`}
    >
      <button
        type="button"
        onClick={() => {
          onRefreshDesktop();
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-left transition hover:bg-[#007AFF] hover:text-white cursor-pointer"
      >
        <RefreshCw size={14} />
        <span>Masaüstünü Yenile</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onNewDesktopFolder();
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-left transition hover:bg-[#007AFF] hover:text-white cursor-pointer"
      >
        <FolderPlus size={14} />
        <span>Yeni Klasör Oluştur</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onOpenApp("explorer");
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-left transition hover:bg-[#007AFF] hover:text-white cursor-pointer"
      >
        <FolderOpen size={14} />
        <span>Dosyalar&apos;ı Aç</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onOpenApp("taskmgr");
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-left transition hover:bg-[#007AFF] hover:text-white cursor-pointer"
      >
        <Activity size={14} />
        <span>Etkinlik İzleyici</span>
      </button>

      <div className="my-1 h-px bg-slate-500/20" />

      <div className="px-3 py-1.5">
        <div className="flex items-center gap-2 text-[11px] font-semibold opacity-70 mb-2">
          <ImageIcon size={13} />
          <span>Duvar Kağıdı</span>
        </div>
        <div className="flex items-center gap-1.5">
          {WALLPAPERS.map((wp) => (
            <button
              key={wp.id}
              type="button"
              title={wp.name}
              onClick={() => {
                onUpdateSettings({ wallpaper: wp.id as WallpaperId });
                onClose();
              }}
              className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
                settings.wallpaper === wp.id
                  ? "border-[#007AFF] scale-110"
                  : "border-white/35 opacity-85 hover:opacity-100"
              }`}
              style={{ background: wp.previewBg }}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          onUpdateSettings({ theme: isDark ? "light" : "dark" });
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-left transition hover:bg-[#007AFF] hover:text-white cursor-pointer"
      >
        {isDark ? <Sun size={14} /> : <Moon size={14} />}
        <span>{isDark ? "Açık Cam Teması" : "Koyu Cam Teması"}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onToggleFullscreen();
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-left transition hover:bg-[#007AFF] hover:text-white cursor-pointer"
      >
        {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        <span>{isFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran"}</span>
      </button>
    </div>
  );
}
