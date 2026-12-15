"use client";

import React, { useEffect, useState } from "react";
import {
  LogOut,
  Maximize2,
  Minimize2,
  Moon,
  Search,
  Sun,
  Wifi,
  WifiOff,
} from "lucide-react";
import { ThemeMode } from "@/lib/os-types";
import { BulutLogo } from "./BulutLogo";

export const TOP_BAR_HEIGHT = 28;

interface TopMenuBarProps {
  desktopCode: string;
  activeAppTitle: string;
  theme: ThemeMode;
  isFullscreen: boolean;
  onToggleStart: () => void;
  onOpenApp: (appId: string) => void;
  onToggleTheme: () => void;
  onToggleFullscreen: () => void;
  onLogout: () => void;
}

export function TopMenuBar({
  desktopCode,
  activeAppTitle,
  theme,
  isFullscreen,
  onToggleStart,
  onOpenApp,
  onToggleTheme,
  onToggleFullscreen,
  onLogout,
}: TopMenuBarProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    const onOn = () => setOnline(true);
    const onOff = () => setOnline(false);
    window.addEventListener("online", onOn);
    window.addEventListener("offline", onOff);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", onOn);
      window.removeEventListener("offline", onOff);
    };
  }, []);

  const isDark = theme === "dark";
  const dateTimeStr = now.toLocaleString("tr-TR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <header
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className={`fixed top-0 left-0 right-0 h-7 z-40 flex items-center justify-between px-3 text-[11px] backdrop-blur-2xl border-b select-none ${
        isDark
          ? "bg-slate-950/45 border-white/12 text-white/95"
          : "bg-white/45 border-white/45 text-slate-900 shadow-[0_1px_8px_rgba(0,0,0,0.06)]"
      }`}
    >
      {/* Left: BulutOS emblem + Active App + Quick Menu */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleStart}
          title="Uygulamalar / Launchpad"
          className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-md hover:bg-white/20 transition cursor-pointer shrink-0"
        >
          <BulutLogo size={15} />
          <span className="font-bold tracking-tight">BulutOS</span>
        </button>

        <span className="font-semibold truncate max-w-[160px]">
          {activeAppTitle}
        </span>

        <nav className="hidden sm:flex items-center gap-1 opacity-85">
          <button
            type="button"
            onClick={() => onOpenApp("explorer")}
            className="px-2 py-0.5 rounded hover:bg-white/20 transition cursor-pointer"
          >
            Dosyalar
          </button>
          <button
            type="button"
            onClick={() => onOpenApp("taskmgr")}
            className="px-2 py-0.5 rounded hover:bg-white/20 transition cursor-pointer"
          >
            Etkinlik
          </button>
          <button
            type="button"
            onClick={() => onOpenApp("terminal")}
            className="px-2 py-0.5 rounded hover:bg-white/20 transition cursor-pointer"
          >
            Terminal
          </button>
        </nav>
      </div>

      {/* Right: Control Center Strip + Clock */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div
          title={`Uzak Masaüstü Kodu: ${desktopCode}`}
          className="hidden md:flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 font-mono text-[10px]"
        >
          {online ? (
            <Wifi size={11} className="text-emerald-400" />
          ) : (
            <WifiOff size={11} className="text-rose-400" />
          )}
          <span>{desktopCode}</span>
        </div>

        <button
          type="button"
          onClick={onToggleStart}
          title="Spotlight / Uygulama Ara"
          className="p-1 rounded-md hover:bg-white/20 transition cursor-pointer"
        >
          <Search size={12} />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={isDark ? "Açık Cam Teması" : "Koyu Cam Teması"}
          className="p-1 rounded-md hover:bg-white/20 transition cursor-pointer"
        >
          {isDark ? <Sun size={12} /> : <Moon size={12} />}
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          title={isFullscreen ? "Tam Ekrandan Çık (Esc)" : "Tam Ekran"}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full transition cursor-pointer ${
            isFullscreen
              ? "bg-[#007AFF] text-white"
              : "hover:bg-white/20"
          }`}
        >
          {isFullscreen ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
          <span className="hidden lg:inline text-[10px] font-medium">
            {isFullscreen ? "Küçült" : "Tam Ekran"}
          </span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          title="Oturumu Kapat"
          className="p-1 rounded-md hover:bg-rose-500/25 transition cursor-pointer"
        >
          <LogOut size={12} />
        </button>

        <span className="pl-1 font-medium tabular-nums">{dateTimeStr}</span>
      </div>
    </header>
  );
}
