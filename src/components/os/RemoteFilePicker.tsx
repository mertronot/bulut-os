"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, FolderOpen, X } from "lucide-react";
import { FsEntry, ThemeMode } from "@/lib/os-types";
import { listFs } from "@/lib/fs-client";
import { FsEntryIcon } from "./AppIcon";

interface RemoteFilePickerProps {
  desktopCode: string;
  theme: ThemeMode;
  initialFolder?: string;
  acceptExtensions?: string[]; // e.g. ['.png', '.jpg']
  title?: string;
  onSelect: (entry: FsEntry) => void;
  onClose: () => void;
}

export function RemoteFilePicker({
  desktopCode,
  theme,
  initialFolder = "",
  acceptExtensions,
  title = "Buluttan Dosya Seç",
  onSelect,
  onClose,
}: RemoteFilePickerProps) {
  const [folder, setFolder] = useState(initialFolder);
  const [entries, setEntries] = useState<FsEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listFs(desktopCode, folder)
      .then((res) => {
        if (!active) return;
        setEntries(res.entries);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Listeleme hatası.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [desktopCode, folder]);

  const isDark = theme === "dark";

  const visibleEntries = entries.filter((e) => {
    if (e.type === "folder") return true;
    if (!acceptExtensions || acceptExtensions.length === 0) return true;
    const lower = e.name.toLowerCase();
    return acceptExtensions.some((ext) => lower.endsWith(ext));
  });

  const goUp = () => {
    if (!folder) return;
    const idx = folder.lastIndexOf("/");
    setFolder(idx === -1 ? "" : folder.slice(0, idx));
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div
        className={`w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[82%] ${
          isDark
            ? "bg-slate-900 border-slate-700 text-slate-100"
            : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        <div
          className={`flex items-center justify-between px-4 py-2.5 border-b ${
            isDark ? "border-slate-800" : "border-slate-200"
          }`}
        >
          <span className="font-semibold text-xs">{title}</span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md hover:bg-slate-500/20 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div
          className={`flex items-center gap-2 px-3 py-2 border-b text-xs ${
            isDark
              ? "border-slate-800 bg-slate-950/50"
              : "border-slate-200 bg-slate-50"
          }`}
        >
          <button
            type="button"
            onClick={goUp}
            disabled={!folder}
            className="p-1 rounded hover:bg-slate-500/20 disabled:opacity-35"
          >
            <ArrowLeft size={14} />
          </button>
          <span className="font-mono opacity-75 truncate">
            /{folder || "Kök"}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto os-scroll p-2 space-y-1">
          {loading ? (
            <div className="py-8 text-center text-xs opacity-60">
              Yükleniyor...
            </div>
          ) : error ? (
            <div className="py-6 text-center text-xs text-rose-400">
              {error}
            </div>
          ) : visibleEntries.length === 0 ? (
            <div className="py-8 text-center text-xs opacity-55 flex flex-col items-center gap-2">
              <FolderOpen size={24} />
              <span>Uygun dosya bulunamadı.</span>
            </div>
          ) : (
            visibleEntries.map((entry) => (
              <button
                key={entry.path}
                type="button"
                onClick={() => {
                  if (entry.type === "folder") {
                    setFolder(entry.path);
                  } else {
                    onSelect(entry);
                  }
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs transition cursor-pointer ${
                  isDark ? "hover:bg-slate-800" : "hover:bg-slate-100"
                }`}
              >
                <FsEntryIcon name={entry.name} type={entry.type} size={17} />
                <span className="truncate font-medium">{entry.name}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
