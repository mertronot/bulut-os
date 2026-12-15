"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  Clock,
  Cpu,
  Layers,
  Power,
  Wifi,
  WifiOff,
} from "lucide-react";
import { AppWindowProps, formatBytes } from "@/lib/os-types";

interface PerfMemory {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

function formatDuration(totalSec: number): string {
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, "0")).join(":");
}

function estimateWindowLoad(appId: string): { memMb: number; loadPct: number } {
  switch (appId) {
    case "photo":
      return { memMb: 48, loadPct: 28 };
    case "pdf":
      return { memMb: 42, loadPct: 24 };
    case "explorer":
      return { memMb: 26, loadPct: 12 };
    case "terminal":
      return { memMb: 18, loadPct: 8 };
    case "qr":
      return { memMb: 16, loadPct: 7 };
    default:
      return { memMb: 14, loadPct: 5 };
  }
}

export function TaskManagerApp({
  windows,
  uptimeSeconds,
  closeWindow,
  focusWindow,
  theme,
  desktopCode,
}: AppWindowProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [memInfo, setMemInfo] = useState<PerfMemory | null>(null);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    const readMemory = () => {
      const perf = performance as unknown as { memory?: PerfMemory };
      if (perf && perf.memory && typeof perf.memory.usedJSHeapSize === "number") {
        setMemInfo({
          usedJSHeapSize: perf.memory.usedJSHeapSize,
          totalJSHeapSize: perf.memory.totalJSHeapSize,
          jsHeapSizeLimit: perf.memory.jsHeapSizeLimit,
        });
      } else {
        setMemInfo(null);
      }
    };
    readMemory();
    const timer = setInterval(readMemory, 2000);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      clearInterval(timer);
    };
  }, []);

  const isDark = theme === "dark";
  const maxZ = windows.reduce((m, w) => Math.max(m, w.z), 0);
  const selectedWindow = windows.find((w) => w.id === selectedId) ?? null;

  return (
    <div
      className={`flex flex-col h-full text-xs ${
        isDark ? "bg-slate-900 text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Top System Info Cards */}
      <div className="grid grid-cols-3 gap-2.5 p-3 border-b border-slate-500/20">
        <div
          className={`rounded-xl p-2.5 border ${
            isDark
              ? "bg-slate-950/60 border-slate-800"
              : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center gap-1.5 opacity-65 mb-1">
            <Layers size={13} />
            <span>Açık Pencere</span>
          </div>
          <div className="text-lg font-bold">{windows.length}</div>
        </div>

        <div
          className={`rounded-xl p-2.5 border ${
            isDark
              ? "bg-slate-950/60 border-slate-800"
              : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center gap-1.5 opacity-65 mb-1">
            <Clock size={13} />
            <span>Çalışma Süresi</span>
          </div>
          <div className="text-lg font-bold font-mono">
            {formatDuration(uptimeSeconds)}
          </div>
        </div>

        <div
          className={`rounded-xl p-2.5 border ${
            isDark
              ? "bg-slate-950/60 border-slate-800"
              : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center gap-1.5 opacity-65 mb-1">
            {online ? (
              <Wifi size={13} className="text-emerald-400" />
            ) : (
              <WifiOff size={13} className="text-rose-400" />
            )}
            <span>Ağ Durumu</span>
          </div>
          <div
            className={`text-sm font-bold mt-1 ${
              online ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {online ? "Çevrimiçi" : "Çevrimdışı"}
          </div>
        </div>
      </div>

      {/* Resource / Memory Indicator */}
      <div
        className={`mx-3 mt-3 rounded-xl p-3 border ${
          isDark
            ? "bg-slate-950/50 border-slate-800"
            : "bg-white border-slate-200"
        }`}
      >
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5 font-semibold">
            <Cpu size={14} className="text-sky-400" />
            <span>Bellek ve Kaynak Kullanımı</span>
          </div>
          <span className="opacity-65 font-mono">Oturum: {desktopCode}</span>
        </div>

        {memInfo ? (
          <div>
            <div className="flex justify-between text-[11px] opacity-75 mb-1">
              <span>
                Kullanılan JS Yığını: {formatBytes(memInfo.usedJSHeapSize)} /{" "}
                {formatBytes(memInfo.totalJSHeapSize)}
              </span>
              <span>Üst Sınır: {formatBytes(memInfo.jsHeapSizeLimit)}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-700/30 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      (memInfo.usedJSHeapSize / memInfo.jsHeapSizeLimit) * 100
                    )
                  )}%`,
                }}
              />
            </div>
          </div>
        ) : (
          <div className="text-[11px] opacity-75 leading-relaxed">
            Bu tarayıcı güvenlik politikası gereği gerçek bellek bilgisini (
            <code>performance.memory</code>) paylaşmıyor; aşağıdaki tabloda
            pencere başına tahmini sistem yükü gösterilmektedir.
          </div>
        )}
      </div>

      {/* Active Windows Table */}
      <div className="flex-1 min-h-0 flex flex-col p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 font-semibold">
            <Activity size={14} className="text-indigo-400" />
            <span>Çalışan Süreçler ({windows.length})</span>
          </div>
          <button
            type="button"
            disabled={!selectedWindow}
            onClick={() => {
              if (selectedWindow) {
                closeWindow(selectedWindow.id);
                setSelectedId(null);
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition ${
              selectedWindow
                ? "bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                : "opacity-35 bg-slate-600 text-white cursor-not-allowed"
            }`}
          >
            <Power size={13} />
            Görevi Sonlandır
          </button>
        </div>

        <div
          className={`flex-1 overflow-y-auto os-scroll rounded-xl border ${
            isDark
              ? "border-slate-800 bg-slate-950/40"
              : "border-slate-200 bg-white"
          }`}
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className={`border-b text-[11px] opacity-65 ${
                  isDark ? "border-slate-800" : "border-slate-200"
                }`}
              >
                <th className="py-2 px-3">Uygulama / Pencere</th>
                <th className="py-2 px-2">Durum</th>
                <th className="py-2 px-2 text-right">Tahmini Yük</th>
                <th className="py-2 px-3 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody>
              {windows.map((win) => {
                const isSelected = win.id === selectedId;
                const est = estimateWindowLoad(win.appId);
                const statusLabel = win.minimized
                  ? "Küçültüldü"
                  : win.z === maxZ
                  ? "Odakta"
                  : "Açık";

                return (
                  <tr
                    key={win.id}
                    onClick={() => setSelectedId(win.id)}
                    onDoubleClick={() => focusWindow(win.id)}
                    className={`border-b last:border-b-0 cursor-pointer transition ${
                      isDark ? "border-slate-800/70" : "border-slate-100"
                    } ${
                      isSelected
                        ? isDark
                          ? "bg-indigo-600/30"
                          : "bg-indigo-100"
                        : isDark
                        ? "hover:bg-slate-800/50"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="py-2 px-3 font-medium">
                      <div className="truncate max-w-[200px]">{win.title}</div>
                      <div className="text-[10px] opacity-55 font-mono">
                        {win.appId} • {win.id}
                      </div>
                    </td>
                    <td className="py-2 px-2">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          win.minimized
                            ? "bg-amber-500/20 text-amber-400"
                            : win.z === maxZ
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "bg-sky-500/20 text-sky-400"
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-right font-mono opacity-80">
                      ~{est.memMb} MB (%{est.loadPct})
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          closeWindow(win.id);
                          if (selectedId === win.id) setSelectedId(null);
                        }}
                        className="px-2 py-1 rounded-md text-[11px] bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 transition cursor-pointer"
                      >
                        Kapat
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
