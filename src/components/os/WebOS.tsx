"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { APPS, getAppById } from "@/apps/registry";
import {
  createFolderInFs,
  getDownloadUrl,
  initDesktop,
  listFs,
  onFsChanged,
  updateRemoteSettings,
} from "@/lib/fs-client";
import {
  DEFAULT_SETTINGS,
  FsEntry,
  OsSettings,
  WindowState,
} from "@/lib/os-types";
import { getWallpaper } from "@/lib/wallpapers";
import { AppIcon, FsEntryIcon } from "./AppIcon";
import { BootScreen } from "./BootScreen";
import { ContextMenu } from "./ContextMenu";
import { LoginScreen } from "./LoginScreen";
import { StartMenu } from "./StartMenu";
import { Taskbar } from "./Taskbar";
import { TOP_BAR_HEIGHT, TopMenuBar } from "./TopMenuBar";
import { TASKBAR_HEIGHT, WindowFrame } from "./WindowFrame";

const SESSION_CODE_KEY = "bulutos_active_code";

export function WebOS() {
  const [phase, setPhase] = useState<"boot" | "login" | "desktop">("boot");
  const [desktopCode, setDesktopCode] = useState<string>("");
  const [settings, setSettings] = useState<OsSettings>(DEFAULT_SETTINGS);
  const [desktopEntries, setDesktopEntries] = useState<FsEntry[]>([]);
  const [usedBytes, setUsedBytes] = useState<number>(0);

  const [windows, setWindows] = useState<WindowState[]>([]);
  const [selectedIconId, setSelectedIconId] = useState<string | null>(null);
  const [startOpen, setStartOpen] = useState<boolean>(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [uptimeSeconds, setUptimeSeconds] = useState<number>(0);

  const [newFolderModal, setNewFolderModal] = useState<boolean>(false);
  const [newFolderName, setNewFolderName] = useState<string>("");
  const [osToast, setOsToast] = useState<string | null>(null);

  const winCounterRef = useRef<number>(1);
  const zCounterRef = useRef<number>(10);

  const showToast = useCallback((msg: string) => {
    setOsToast(msg);
    setTimeout(() => {
      setOsToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  // Sync fullscreen state (including Esc exit)
  useEffect(() => {
    const syncFs = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", syncFs);
    return () => document.removeEventListener("fullscreenchange", syncFs);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast("Tarayıcı tam ekran geçişini engelledi.");
    }
  }, [showToast]);

  const refreshDesktopFiles = useCallback(async (code: string) => {
    if (!code) return;
    try {
      const res = await listFs(code, "Masaüstü");
      setDesktopEntries(res.entries);
      setUsedBytes(res.usedBytes);
    } catch {
      // Ignore transient errors during background refresh
    }
  }, []);

  const connectToDesktop = useCallback(
    async (code: string) => {
      const info = await initDesktop(code);
      setDesktopCode(info.code);
      setSettings(info.settings);
      setUsedBytes(info.usedBytes);
      setWindows([]);
      setUptimeSeconds(0);
      sessionStorage.setItem(SESSION_CODE_KEY, info.code);
      await refreshDesktopFiles(info.code);
      setPhase("desktop");
      if (info.isNew) {
        showToast(
          `Yeni bulut masaüstü "${info.code}" hazır! Belgeler/Merhaba.txt oluşturuldu.`
        );
      }
    },
    [refreshDesktopFiles, showToast]
  );

  const handleBootComplete = useCallback(() => {
    const saved = sessionStorage.getItem(SESSION_CODE_KEY);
    if (saved) {
      connectToDesktop(saved).catch(() => {
        sessionStorage.removeItem(SESSION_CODE_KEY);
        setPhase("login");
      });
    } else {
      setPhase("login");
    }
  }, [connectToDesktop]);

  // Listen to filesystem updates while active
  useEffect(() => {
    if (phase !== "desktop" || !desktopCode) return;
    return onFsChanged(() => {
      refreshDesktopFiles(desktopCode);
    });
  }, [phase, desktopCode, refreshDesktopFiles]);

  // Uptime timer
  useEffect(() => {
    if (phase !== "desktop") return;
    const timer = setInterval(() => {
      setUptimeSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_CODE_KEY);
    setDesktopCode("");
    setWindows([]);
    setDesktopEntries([]);
    setStartOpen(false);
    setContextMenu(null);
    setPhase("login");
  };

  const handleUpdateSettings = useCallback(
    async (partial: Partial<OsSettings>) => {
      setSettings((prev) => ({ ...prev, ...partial }));
      if (!desktopCode) return;
      try {
        const saved = await updateRemoteSettings(desktopCode, partial);
        setSettings(saved);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Ayarlar kaydedilemedi."
        );
      }
    },
    [desktopCode, showToast]
  );

  const openApp = useCallback(
    (
      appId: string,
      payload?: Record<string, unknown>,
      customTitle?: string
    ) => {
      const app = getAppById(appId);
      if (!app) return;

      const id = `w${winCounterRef.current++}`;
      const z = ++zCounterRef.current;

      const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
      const vh =
        (typeof window !== "undefined" ? window.innerHeight : 720) -
        TASKBAR_HEIGHT;

      const w = Math.min(app.defaultSize.w, Math.max(app.minSize.w, vw - 48));
      const h = Math.min(
        app.defaultSize.h,
        Math.max(app.minSize.h, vh - TOP_BAR_HEIGHT - 32)
      );
      const offset = (winCounterRef.current % 6) * 26;
      const x = Math.max(16, Math.min(vw - w - 16, 80 + offset));
      const y = Math.max(
        TOP_BAR_HEIGHT + 12,
        Math.min(vh - h - 16, TOP_BAR_HEIGHT + 24 + offset)
      );

      const nextWin: WindowState = {
        id,
        appId: app.id,
        title: customTitle ?? app.title,
        x,
        y,
        w,
        h,
        z,
        minimized: false,
        maximized: false,
        payload,
      };

      setWindows((prev) => [...prev, nextWin]);
      setStartOpen(false);
      setContextMenu(null);
    },
    []
  );

  const focusWindow = useCallback((id: string) => {
    const z = ++zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, z, minimized: false } : w))
    );
  }, []);

  const closeWindow = useCallback((id: string) => {
    setWindows((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, minimized: true } : w))
    );
  }, []);

  const toggleMaximizeWindow = useCallback((id: string) => {
    const z = ++zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, maximized: !w.maximized, z, minimized: false } : w
      )
    );
  }, []);

  const updateWindowRect = useCallback(
    (id: string, rect: { x: number; y: number; w: number; h: number }) => {
      setWindows((prev) =>
        prev.map((w) => (w.id === id ? { ...w, ...rect } : w))
      );
    },
    []
  );

  const openDesktopEntry = (entry: FsEntry) => {
    if (entry.type === "folder") {
      openApp(
        "explorer",
        { initialPath: entry.path },
        `Dosya Gezgini — ${entry.name}`
      );
      return;
    }
    const lower = entry.name.toLowerCase();
    if (
      lower.endsWith(".txt") ||
      lower.endsWith(".md") ||
      lower.endsWith(".log") ||
      lower.endsWith(".csv") ||
      lower.endsWith(".html") ||
      lower.endsWith(".htm") ||
      lower.endsWith(".doc")
    ) {
      openApp("notepad", { filePath: entry.path }, `Kelime İşlemci — ${entry.name}`);
      return;
    }
    if (lower.endsWith(".json")) {
      openApp("json", { filePath: entry.path }, `JSON Biçimlendirici — ${entry.name}`);
      return;
    }
    if (
      lower.endsWith(".png") ||
      lower.endsWith(".jpg") ||
      lower.endsWith(".jpeg") ||
      lower.endsWith(".webp") ||
      lower.endsWith(".gif")
    ) {
      openApp("photo", { filePath: entry.path }, `Fotoğraf Editörü — ${entry.name}`);
      return;
    }
    if (lower.endsWith(".pdf")) {
      openApp("pdf", { filePath: entry.path }, `PDF Araçları — ${entry.name}`);
      return;
    }
    const a = document.createElement("a");
    a.href = getDownloadUrl(desktopCode, entry.path, false);
    a.download = entry.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  if (phase === "boot") {
    return <BootScreen onComplete={handleBootComplete} />;
  }

  if (phase === "login") {
    return (
      <LoginScreen
        onConnect={connectToDesktop}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
      />
    );
  }

  const wp = getWallpaper(settings.wallpaper);
  const visibleWindows = windows.filter((w) => !w.minimized);
  const focusedWindow =
    visibleWindows.length > 0
      ? visibleWindows.reduce((top, cur) => (cur.z > top.z ? cur : top))
      : null;
  const focusedWindowId = focusedWindow?.id ?? null;
  const activeAppTitle = focusedWindow
    ? getAppById(focusedWindow.appId)?.title ?? focusedWindow.title
    : "Masaüstü";

  const handleTaskbarWindowClick = (id: string) => {
    const win = windows.find((w) => w.id === id);
    if (!win) return;
    if (win.minimized) {
      focusWindow(id);
    } else if (focusedWindowId === id) {
      minimizeWindow(id);
    } else {
      focusWindow(id);
    }
  };

  return (
    <div
      className="fixed inset-0 overflow-hidden select-none"
      style={{ background: wp.backgroundStyle }}
      onClick={() => {
        setSelectedIconId(null);
        setStartOpen(false);
        setContextMenu(null);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        setStartOpen(false);
        setContextMenu({ x: e.clientX, y: e.clientY });
      }}
    >
      {/* Decorative Wallpaper Vector Overlay */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-95"
        style={{ backgroundImage: `url("${wp.overlaySvg}")` }}
      />

      {/* macOS 27 Liquid Glass Top Menu Bar */}
      <TopMenuBar
        desktopCode={desktopCode}
        activeAppTitle={activeAppTitle}
        theme={settings.theme}
        isFullscreen={isFullscreen}
        onToggleStart={() => {
          setStartOpen((o) => !o);
          setContextMenu(null);
        }}
        onOpenApp={(appId) => openApp(appId)}
        onToggleTheme={() =>
          handleUpdateSettings({
            theme: settings.theme === "dark" ? "light" : "dark",
          })
        }
        onToggleFullscreen={toggleFullscreen}
        onLogout={handleLogout}
      />

      {/* Desktop Icon Grid (Liquid Glass Squircle Apps + Masaüstü/ files & folders) */}
      <main
        className="relative z-10 w-full px-4 pb-4 grid grid-flow-col auto-cols-[96px] grid-rows-[repeat(auto-fill,100px)] gap-2 content-start items-start"
        style={{
          paddingTop: `${TOP_BAR_HEIGHT + 12}px`,
          height: `calc(100vh - ${TASKBAR_HEIGHT}px)`,
        }}
      >
        {APPS.map((app) => {
          const iconId = `app:${app.id}`;
          const selected = selectedIconId === iconId;
          return (
            <button
              key={app.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedIconId(iconId);
                setStartOpen(false);
                setContextMenu(null);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                openApp(app.id);
              }}
              onContextMenu={(e) => e.stopPropagation()}
              title={`${app.title} — ${app.description}`}
              className={`group w-24 h-24 rounded-2xl p-2 flex flex-col items-center justify-start gap-1.5 text-center transition cursor-pointer ${
                selected
                  ? "bg-[#007AFF]/28 ring-1 ring-[#38BDF8]/85 backdrop-blur-xs"
                  : "hover:bg-white/12"
              }`}
            >
              <div className="transition-transform group-hover:scale-105">
                <AppIcon
                  iconKey={app.iconKey}
                  accentFrom={app.accentFrom}
                  accentTo={app.accentTo}
                  size="lg"
                />
              </div>
              <span className="text-[11px] font-medium text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] leading-tight line-clamp-2">
                {app.title}
              </span>
            </button>
          );
        })}

        {desktopEntries.map((entry) => {
          const iconId = `fs:${entry.path}`;
          const selected = selectedIconId === iconId;
          return (
            <button
              key={entry.path}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedIconId(iconId);
                setStartOpen(false);
                setContextMenu(null);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                openDesktopEntry(entry);
              }}
              onContextMenu={(e) => e.stopPropagation()}
              title={entry.path}
              className={`group w-24 h-24 rounded-2xl p-2 flex flex-col items-center justify-start gap-1.5 text-center transition cursor-pointer ${
                selected
                  ? "bg-[#007AFF]/28 ring-1 ring-[#38BDF8]/85 backdrop-blur-xs"
                  : "hover:bg-white/12"
              }`}
            >
              {entry.type === "folder" ? (
                <div className="w-13 h-13 flex items-center justify-center transition-transform group-hover:scale-105">
                  <FsEntryIcon
                    name={entry.name}
                    type="folder"
                    size={48}
                  />
                </div>
              ) : (
                <div className="w-13 h-13 rounded-[15px] bg-white/18 border border-white/35 backdrop-blur-md flex items-center justify-center shadow-[0_8px_18px_rgba(0,0,0,0.22)] transition-transform group-hover:scale-105">
                  <FsEntryIcon
                    name={entry.name}
                    type={entry.type}
                    size={26}
                  />
                </div>
              )}
              <span className="text-[11px] font-medium text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] leading-tight line-clamp-2 break-all">
                {entry.name}
              </span>
            </button>
          );
        })}
      </main>

      {/* Open Windows */}
      {windows.map((win) => {
        const app = getAppById(win.appId);
        if (!app) return null;
        const AppComponent = app.component;
        return (
          <WindowFrame
            key={win.id}
            win={win}
            app={app}
            isFocused={focusedWindowId === win.id}
            theme={settings.theme}
            onFocus={focusWindow}
            onClose={closeWindow}
            onMinimize={minimizeWindow}
            onToggleMaximize={toggleMaximizeWindow}
            onUpdateRect={updateWindowRect}
          >
            <AppComponent
              windowId={win.id}
              desktopCode={desktopCode}
              theme={settings.theme}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              payload={win.payload}
              openApp={openApp}
              closeWindow={closeWindow}
              focusWindow={focusWindow}
              windows={windows}
              uptimeSeconds={uptimeSeconds}
            />
          </WindowFrame>
        );
      })}

      {/* Start Menu */}
      {startOpen && (
        <StartMenu
          desktopCode={desktopCode}
          settings={settings}
          usedBytes={usedBytes}
          isFullscreen={isFullscreen}
          onOpenApp={(appId) => openApp(appId)}
          onUpdateSettings={handleUpdateSettings}
          onToggleFullscreen={toggleFullscreen}
          onLogout={handleLogout}
          onClose={() => setStartOpen(false)}
        />
      )}

      {/* Desktop Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          settings={settings}
          isFullscreen={isFullscreen}
          onUpdateSettings={handleUpdateSettings}
          onNewDesktopFolder={() => {
            setNewFolderName("");
            setNewFolderModal(true);
          }}
          onRefreshDesktop={() => refreshDesktopFiles(desktopCode)}
          onOpenApp={(appId) => openApp(appId)}
          onToggleFullscreen={toggleFullscreen}
          onClose={() => setContextMenu(null)}
        />
      )}

      {/* New Desktop Folder Modal */}
      {newFolderModal && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newFolderName.trim()) return;
              try {
                await createFolderInFs(
                  desktopCode,
                  "Masaüstü",
                  newFolderName.trim()
                );
                setNewFolderModal(false);
                await refreshDesktopFiles(desktopCode);
              } catch (err) {
                showToast(
                  err instanceof Error
                    ? err.message
                    : "Klasör oluşturulamadı."
                );
              }
            }}
            className={`w-80 rounded-2xl border p-4 shadow-2xl space-y-3 text-xs backdrop-blur-2xl ${
              settings.theme === "dark"
                ? "bg-slate-900/85 border-white/20 text-slate-100"
                : "bg-white/90 border-white/80 text-slate-900"
            }`}
          >
            <div className="font-semibold text-sm">
              Masaüstünde Yeni Klasör
            </div>
            <input
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Klasör adı..."
              className={`w-full px-3 py-2 rounded-xl border outline-none ${
                settings.theme === "dark"
                  ? "bg-slate-950/70 border-white/20 focus:border-[#0A84FF]"
                  : "bg-white border-slate-300 focus:border-[#007AFF]"
              }`}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewFolderModal(false)}
                className="px-3 py-1.5 rounded-lg opacity-75 hover:opacity-100 cursor-pointer"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#007AFF] hover:bg-[#0A84FF] text-white font-medium cursor-pointer"
              >
                Oluştur
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Toast Notification */}
      {osToast && (
        <div className="fixed top-10 right-4 z-50 px-4 py-2.5 rounded-2xl bg-slate-900/75 border border-white/25 text-white text-xs shadow-2xl backdrop-blur-2xl">
          {osToast}
        </div>
      )}

      {/* Floating Liquid Glass Bottom Dock */}
      <Taskbar
        desktopCode={desktopCode}
        theme={settings.theme}
        windows={windows}
        focusedWindowId={focusedWindowId}
        startOpen={startOpen}
        isFullscreen={isFullscreen}
        onToggleStart={() => {
          setStartOpen((o) => !o);
          setContextMenu(null);
        }}
        onOpenApp={(appId) => openApp(appId)}
        onWindowClick={handleTaskbarWindowClick}
        onToggleTheme={() =>
          handleUpdateSettings({
            theme: settings.theme === "dark" ? "light" : "dark",
          })
        }
        onToggleFullscreen={toggleFullscreen}
      />
    </div>
  );
}
