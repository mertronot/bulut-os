"use client";

import React, { useEffect, useState } from "react";
import { Maximize2, Minimize2, Moon, Sun } from "lucide-react";
import { getAppById } from "@/apps/registry";
import { ThemeMode, WindowState } from "@/lib/os-types";
import { AppIcon } from "./AppIcon";

interface TaskbarProps {
  desktopCode: string;
  theme: ThemeMode;
  windows: WindowState[];
  focusedWindowId: string | null;
  startOpen: boolean;
  isFullscreen: boolean;
  onToggleStart: () => void;
  onOpenApp: (appId: string) => void;
  onWindowClick: (id: string) => void;
  onToggleTheme: () => void;
  onToggleFullscreen: () => void;
}

const PINNED_DOCK_APPS = ["explorer", "notepad", "photo", "pdf", "terminal"];

function LaunchpadIcon() {
  return (
    <div className="w-9 h-9 rounded-[11px] bg-gradient-to-br from-white/75 via-sky-100/75 to-indigo-200/75 border border-white/60 shadow-md flex items-center justify-center">
      <div className="grid grid-cols-3 gap-0.5">
        {[
          "#FF5F57",
          "#FEBC2E",
          "#28C840",
          "#38BDF8",
          "#007AFF",
          "#6366F1",
          "#EC4899",
          "#F59E0B",
          "#14B8A6",
        ].map((c, idx) => (
          <span
            key={idx}
            className="w-1.5 h-1.5 rounded-[2px]"
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
    </div>
  );
}

export function Taskbar({
  theme,
  windows,
  focusedWindowId,
  startOpen,
  isFullscreen,
  onToggleStart,
  onOpenApp,
  onWindowClick,
  onToggleTheme,
  onToggleFullscreen,
}: TaskbarProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const isDark = theme === "dark";
  const timeStr = now.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  // Pinned apps that aren't currently open + all open windows
  const pinnedOnly = PINNED_DOCK_APPS.filter(
    (appId) => !windows.some((w) => w.appId === appId)
  );

  return (
    <footer
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="fixed bottom-2 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-24px)] select-none"
    >
      <div
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-[22px] border backdrop-blur-3xl shadow-[0_20px_50px_rgba(0,0,0,0.32)] transition ${
          isDark
            ? "bg-slate-900/52 border-white/20 text-white"
            : "bg-white/48 border-white/65 text-slate-900"
        }`}
      >
        {/* Launchpad / Applications */}
        <button
          type="button"
          onClick={onToggleStart}
          title="Launchpad — Tüm Uygulamalar"
          className={`relative group p-1 rounded-2xl transition-transform hover:-translate-y-1 hover:scale-108 cursor-pointer ${
            startOpen ? "ring-2 ring-[#0A84FF] bg-white/25" : ""
          }`}
        >
          <LaunchpadIcon />
        </button>

        <div
          className={`h-7 w-px mx-0.5 ${
            isDark ? "bg-white/18" : "bg-black/15"
          }`}
        />

        {/* Pinned Quick Apps (when not already open) */}
        {pinnedOnly.map((appId) => {
          const app = getAppById(appId);
          if (!app) return null;
          return (
            <button
              key={`pin:${app.id}`}
              type="button"
              onClick={() => onOpenApp(app.id)}
              title={app.title}
              className="relative group p-1 rounded-2xl transition-transform hover:-translate-y-1 hover:scale-108 cursor-pointer"
            >
              <AppIcon
                iconKey={app.iconKey}
                accentFrom={app.accentFrom}
                accentTo={app.accentTo}
                size="md"
              />
            </button>
          );
        })}

        {pinnedOnly.length > 0 && windows.length > 0 && (
          <div
            className={`h-7 w-px mx-0.5 ${
              isDark ? "bg-white/18" : "bg-black/15"
            }`}
          />
        )}

        {/* Open Windows */}
        <div className="flex items-center gap-1 overflow-x-auto max-w-[52vw]">
          {windows.map((win) => {
            const app = getAppById(win.appId);
            if (!app) return null;
            const active = !win.minimized && focusedWindowId === win.id;
            return (
              <button
                key={win.id}
                type="button"
                onClick={() => onWindowClick(win.id)}
                title={win.title}
                className={`relative flex items-center gap-1.5 px-1.5 py-1 rounded-2xl transition-all hover:-translate-y-1 cursor-pointer shrink-0 ${
                  active
                    ? isDark
                      ? "bg-white/22 ring-1 ring-white/30"
                      : "bg-white/65 ring-1 ring-white/80 shadow-xs"
                    : win.minimized
                    ? "opacity-65 hover:opacity-100 hover:bg-white/15"
                    : "hover:bg-white/18"
                }`}
              >
                <AppIcon
                  iconKey={app.iconKey}
                  accentFrom={app.accentFrom}
                  accentTo={app.accentTo}
                  size="md"
                />
                <span className="hidden lg:inline text-[11px] font-medium max-w-[110px] truncate pr-1">
                  {win.title}
                </span>
                {/* macOS Dock active indicator dot */}
                <span
                  className={`absolute -bottom-0.5 left-1/2 -translate-x-1/2 rounded-full transition-all ${
                    active
                      ? "w-1.5 h-1.5 bg-[#0A84FF] shadow-[0_0_6px_#0A84FF]"
                      : win.minimized
                      ? "w-1 h-1 bg-amber-400"
                      : isDark
                      ? "w-1 h-1 bg-white/75"
                      : "w-1 h-1 bg-slate-700/75"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div
          className={`h-7 w-px mx-0.5 ${
            isDark ? "bg-white/18" : "bg-black/15"
          }`}
        />

        {/* Dock Quick Controls: Theme, Fullscreen & Time */}
        <button
          type="button"
          onClick={onToggleTheme}
          title={isDark ? "Açık Cam Teması" : "Koyu Cam Teması"}
          className={`p-2 rounded-xl transition cursor-pointer ${
            isDark ? "hover:bg-white/15" : "hover:bg-white/55"
          }`}
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          title={isFullscreen ? "Tam Ekrandan Çık (Esc)" : "Tam Ekran"}
          className={`p-2 rounded-xl transition cursor-pointer ${
            isFullscreen
              ? "bg-[#007AFF] text-white"
              : isDark
              ? "hover:bg-white/15"
              : "hover:bg-white/55"
          }`}
        >
          {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>

        <div className="px-2 text-[11px] font-semibold font-mono tabular-nums opacity-85 hidden sm:block">
          {timeStr}
        </div>
      </div>
    </footer>
  );
}
