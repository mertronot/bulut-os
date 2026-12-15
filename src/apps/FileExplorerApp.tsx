"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  FolderPlus,
  HardDrive,
  Home,
  Image as ImageIcon,
  Monitor,
  FileText,
  Pencil,
  RefreshCw,
  Trash2,
  Upload,
  AlertCircle,
  X,
  FolderOpen,
} from "lucide-react";
import {
  AppWindowProps,
  formatBytes,
  FsEntry,
  MAX_DESKTOP_QUOTA,
} from "@/lib/os-types";
import {
  createFolderInFs,
  deleteEntryInFs,
  getDownloadUrl,
  listFs,
  onFsChanged,
  renameEntryInFs,
  uploadFileToFs,
} from "@/lib/fs-client";
import { FsEntryIcon } from "@/components/os/AppIcon";

export function FileExplorerApp({
  desktopCode,
  theme,
  payload,
  openApp,
}: AppWindowProps) {
  const initialPath =
    typeof payload?.initialPath === "string" ? payload.initialPath : "";
  const [currentPath, setCurrentPath] = useState<string>(initialPath);
  const [entries, setEntries] = useState<FsEntry[]>([]);
  const [usedBytes, setUsedBytes] = useState<number>(0);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [newFolderMode, setNewFolderMode] = useState<boolean>(false);
  const [newFolderName, setNewFolderName] = useState<string>("");
  const [renamingEntry, setRenamingEntry] = useState<FsEntry | null>(null);
  const [renameValue, setRenameValue] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDark = theme === "dark";

  const refresh = useCallback(
    async (targetPath = currentPath) => {
      setLoading(true);
      setError(null);
      try {
        const res = await listFs(desktopCode, targetPath);
        setEntries(res.entries);
        setUsedBytes(res.usedBytes);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Klasör listelenemedi."
        );
      } finally {
        setLoading(false);
      }
    },
    [desktopCode, currentPath]
  );

  useEffect(() => {
    let active = true;
    listFs(desktopCode, currentPath)
      .then((res) => {
        if (!active) return;
        setEntries(res.entries);
        setUsedBytes(res.usedBytes);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Klasör listelenemedi."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [desktopCode, currentPath]);

  useEffect(() => {
    return onFsChanged(() => {
      refresh(currentPath);
    });
  }, [currentPath, refresh]);

  const selectedEntry = entries.find((e) => e.path === selectedPath) ?? null;

  const navigateTo = (nextPath: string) => {
    setSelectedPath(null);
    setNewFolderMode(false);
    setRenamingEntry(null);
    setCurrentPath(nextPath);
  };

  const goUp = () => {
    if (!currentPath) return;
    const idx = currentPath.lastIndexOf("/");
    navigateTo(idx === -1 ? "" : currentPath.slice(0, idx));
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setError(null);
    setNotice(null);
    setBusy(true);

    let runningUsed = usedBytes;
    const uploadedNames: string[] = [];

    try {
      for (const file of files) {
        const res = await uploadFileToFs(
          desktopCode,
          currentPath,
          file,
          file.name,
          runningUsed
        );
        runningUsed = res.usedBytes;
        uploadedNames.push(file.name);
      }
      setNotice(
        uploadedNames.length === 1
          ? `"${uploadedNames[0]}" başarıyla yüklendi.`
          : `${uploadedNames.length} dosya başarıyla yüklendi.`
      );
      await refresh(currentPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dosya yüklenemedi.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setError(null);
    setBusy(true);
    try {
      await createFolderInFs(desktopCode, currentPath, newFolderName.trim());
      setNewFolderName("");
      setNewFolderMode(false);
      await refresh(currentPath);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Klasör oluşturulamadı."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingEntry || !renameValue.trim()) return;
    setError(null);
    setBusy(true);
    try {
      await renameEntryInFs(
        desktopCode,
        renamingEntry.path,
        renameValue.trim(),
        renamingEntry.type === "folder"
      );
      setRenamingEntry(null);
      setRenameValue("");
      setSelectedPath(null);
      await refresh(currentPath);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Yeniden adlandırma başarısız."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (entry: FsEntry) => {
    setError(null);
    setBusy(true);
    try {
      await deleteEntryInFs(
        desktopCode,
        entry.path,
        entry.type === "folder"
      );
      setSelectedPath(null);
      setNotice(`"${entry.name}" silindi.`);
      await refresh(currentPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Silme işlemi başarısız.");
    } finally {
      setBusy(false);
    }
  };

  const triggerDownload = (entry: FsEntry) => {
    const a = document.createElement("a");
    a.href = getDownloadUrl(desktopCode, entry.path, false);
    a.download = entry.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const openEntry = (entry: FsEntry) => {
    if (entry.type === "folder") {
      navigateTo(entry.path);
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
    triggerDownload(entry);
  };

  const breadcrumbs = currentPath ? currentPath.split("/") : [];
  const quotaPct = Math.min(100, Math.round((usedBytes / MAX_DESKTOP_QUOTA) * 100));

  const sidebarItems = [
    { label: "Kök Dizin", path: "", icon: Home },
    { label: "Masaüstü", path: "Masaüstü", icon: Monitor },
    { label: "Belgeler", path: "Belgeler", icon: FileText },
    { label: "Resimler", path: "Resimler", icon: ImageIcon },
  ];

  return (
    <div
      className={`flex flex-col h-full text-sm ${
        isDark ? "bg-slate-900 text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Navigation & Path Bar */}
      <div
        className={`flex items-center gap-2 px-3 py-2 border-b ${
          isDark
            ? "border-slate-800 bg-slate-900/90"
            : "border-slate-200 bg-white"
        }`}
      >
        <button
          type="button"
          onClick={goUp}
          disabled={!currentPath || loading}
          title="Üst Klasör"
          className={`p-1.5 rounded-lg transition ${
            !currentPath
              ? "opacity-35 cursor-not-allowed"
              : isDark
              ? "hover:bg-slate-800"
              : "hover:bg-slate-100"
          }`}
        >
          <ArrowLeft size={16} />
        </button>
        <button
          type="button"
          onClick={() => refresh(currentPath)}
          disabled={loading}
          title="Yenile"
          className={`p-1.5 rounded-lg transition ${
            isDark ? "hover:bg-slate-800" : "hover:bg-slate-100"
          }`}
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>

        {/* Breadcrumb */}
        <div
          className={`flex-1 flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs overflow-x-auto ${
            isDark
              ? "bg-slate-950 border-slate-800 text-slate-300"
              : "bg-slate-100 border-slate-200 text-slate-700"
          }`}
        >
          <button
            type="button"
            onClick={() => navigateTo("")}
            className="hover:underline font-medium shrink-0"
          >
            {desktopCode}:/
          </button>
          {breadcrumbs.map((seg, idx) => {
            const segPath = breadcrumbs.slice(0, idx + 1).join("/");
            return (
              <React.Fragment key={segPath}>
                <span className="opacity-50">/</span>
                <button
                  type="button"
                  onClick={() => navigateTo(segPath)}
                  className="hover:underline truncate max-w-[140px]"
                >
                  {seg}
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Action Toolbar */}
      <div
        className={`flex flex-wrap items-center gap-2 px-3 py-2 border-b ${
          isDark
            ? "border-slate-800 bg-slate-900/60"
            : "border-slate-200 bg-slate-100/70"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setNewFolderMode(true);
            setRenamingEntry(null);
          }}
          disabled={busy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
        >
          <FolderPlus size={14} />
          Yeni Klasör
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-sky-600 hover:bg-sky-500 text-white transition cursor-pointer"
        >
          <Upload size={14} />
          Dosya Yükle
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) {
              handleUploadFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />

        {selectedEntry && (
          <>
            <div
              className={`h-4 w-px mx-1 ${
                isDark ? "bg-slate-700" : "bg-slate-300"
              }`}
            />
            {selectedEntry.type === "file" && (
              <button
                type="button"
                onClick={() => triggerDownload(selectedEntry)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  isDark
                    ? "bg-slate-800 hover:bg-slate-700 text-emerald-400"
                    : "bg-white hover:bg-slate-200 text-emerald-700 border border-slate-200"
                }`}
              >
                <Download size={14} />
                İndir
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setRenamingEntry(selectedEntry);
                setRenameValue(selectedEntry.name);
                setNewFolderMode(false);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                isDark
                  ? "bg-slate-800 hover:bg-slate-700"
                  : "bg-white hover:bg-slate-200 border border-slate-200"
              }`}
            >
              <Pencil size={14} />
              Yeniden Adlandır
            </button>
            <button
              type="button"
              onClick={() => handleDelete(selectedEntry)}
              disabled={busy}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                isDark
                  ? "bg-rose-950/60 hover:bg-rose-900/80 text-rose-300"
                  : "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200"
              }`}
            >
              <Trash2 size={14} />
              Sil
            </button>
          </>
        )}
      </div>

      {/* Inline forms */}
      {newFolderMode && (
        <form
          onSubmit={handleCreateFolder}
          className={`flex items-center gap-2 px-3 py-2 border-b ${
            isDark
              ? "border-slate-800 bg-indigo-950/30"
              : "border-slate-200 bg-indigo-50"
          }`}
        >
          <span className="text-xs font-medium">Klasör adı:</span>
          <input
            autoFocus
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Örn. Projeler"
            className={`px-2.5 py-1 rounded-md text-xs border outline-none ${
              isDark
                ? "bg-slate-950 border-slate-700 text-white"
                : "bg-white border-slate-300 text-slate-900"
            }`}
          />
          <button
            type="submit"
            disabled={busy}
            className="px-2.5 py-1 rounded-md text-xs bg-indigo-600 text-white hover:bg-indigo-500"
          >
            Oluştur
          </button>
          <button
            type="button"
            onClick={() => setNewFolderMode(false)}
            className="px-2 py-1 text-xs opacity-70 hover:opacity-100"
          >
            İptal
          </button>
        </form>
      )}

      {renamingEntry && (
        <form
          onSubmit={handleRenameSubmit}
          className={`flex items-center gap-2 px-3 py-2 border-b ${
            isDark
              ? "border-slate-800 bg-amber-950/20"
              : "border-slate-200 bg-amber-50"
          }`}
        >
          <span className="text-xs font-medium">Yeni ad:</span>
          <input
            autoFocus
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            className={`px-2.5 py-1 rounded-md text-xs border outline-none ${
              isDark
                ? "bg-slate-950 border-slate-700 text-white"
                : "bg-white border-slate-300 text-slate-900"
            }`}
          />
          <button
            type="submit"
            disabled={busy}
            className="px-2.5 py-1 rounded-md text-xs bg-amber-600 text-white hover:bg-amber-500"
          >
            Kaydet
          </button>
          <button
            type="button"
            onClick={() => setRenamingEntry(null)}
            className="px-2 py-1 text-xs opacity-70 hover:opacity-100"
          >
            İptal
          </button>
        </form>
      )}

      {/* Alerts */}
      {error && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-rose-500/15 border-b border-rose-500/30 text-rose-400 text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)}>
            <X size={14} />
          </button>
        </div>
      )}
      {notice && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-emerald-500/15 border-b border-emerald-500/30 text-emerald-400 text-xs">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* Main Split View */}
      <div className="flex-1 flex min-h-0">
        {/* Sidebar */}
        <aside
          className={`w-40 shrink-0 border-r p-2 flex flex-col gap-1 ${
            isDark
              ? "border-slate-800 bg-slate-950/40"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="text-[10px] font-semibold uppercase tracking-wider opacity-50 px-2 py-1">
            Konumlar
          </div>
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = currentPath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigateTo(item.path)}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left transition cursor-pointer ${
                  active
                    ? "bg-indigo-600 text-white font-medium"
                    : isDark
                    ? "hover:bg-slate-800 text-slate-300"
                    : "hover:bg-slate-100 text-slate-700"
                }`}
              >
                <Icon size={14} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* File List + Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) {
              handleUploadFiles(e.dataTransfer.files);
            }
          }}
          onClick={() => setSelectedPath(null)}
          className={`flex-1 relative overflow-y-auto os-scroll p-3 transition ${
            isDragging
              ? "ring-2 ring-inset ring-sky-400 bg-sky-500/10"
              : ""
          }`}
        >
          {isDragging && (
            <div className="pointer-events-none absolute inset-3 rounded-xl border-2 border-dashed border-sky-400 flex items-center justify-center bg-sky-950/40 backdrop-blur-xs z-10">
              <div className="text-center text-sky-200">
                <Upload size={32} className="mx-auto mb-2" />
                <p className="font-semibold">
                  Dosyaları buraya bırakarak yükleyin
                </p>
                <p className="text-xs opacity-80">
                  Dosya başına maks. 3 MB • Toplam kota 20 MB
                </p>
              </div>
            </div>
          )}

          {loading ? (
            <div className="h-full flex items-center justify-center text-xs opacity-60">
              Bulut dosyaları yükleniyor...
            </div>
          ) : entries.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center opacity-55 gap-2">
              <FolderOpen size={36} />
              <p className="text-xs">
                Bu klasör boş. Dosya sürükleyip bırakabilir veya &ldquo;Dosya
                Yükle&rdquo; düğmesini kullanabilirsiniz.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-1">
              {entries.map((entry) => {
                const isSelected = selectedPath === entry.path;
                return (
                  <div
                    key={entry.path}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPath(entry.path);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      openEntry(entry);
                    }}
                    className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg cursor-pointer transition ${
                      isSelected
                        ? isDark
                          ? "bg-indigo-600/35 ring-1 ring-indigo-400/60"
                          : "bg-indigo-100 ring-1 ring-indigo-400"
                        : isDark
                        ? "hover:bg-slate-800/70"
                        : "hover:bg-slate-200/70"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FsEntryIcon
                        name={entry.name}
                        type={entry.type}
                        size={19}
                      />
                      <span className="truncate font-medium text-xs">
                        {entry.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 shrink-0 text-[11px] opacity-65">
                      <span>
                        {entry.type === "folder"
                          ? "Klasör"
                          : formatBytes(entry.size)}
                      </span>
                      <span className="hidden sm:inline w-28 text-right">
                        {new Date(entry.updatedAt).toLocaleDateString("tr-TR", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Status & Quota Footer */}
      <div
        className={`flex items-center justify-between gap-4 px-3 py-1.5 border-t text-[11px] ${
          isDark
            ? "border-slate-800 bg-slate-950/70 text-slate-400"
            : "border-slate-200 bg-white text-slate-600"
        }`}
      >
        <span>
          {entries.length} öğe • Dosya sınırı: 3 MB • Çift tıklayarak açın
        </span>
        <div className="flex items-center gap-2">
          <HardDrive size={12} />
          <span>
            {formatBytes(usedBytes)} / 20 MB (%{quotaPct})
          </span>
          <div className="w-24 h-1.5 rounded-full bg-slate-700/40 overflow-hidden">
            <div
              className={`h-full transition-all ${
                quotaPct > 85
                  ? "bg-rose-500"
                  : quotaPct > 65
                  ? "bg-amber-500"
                  : "bg-sky-500"
              }`}
              style={{ width: `${quotaPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
