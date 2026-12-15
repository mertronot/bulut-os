"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Crop,
  Download,
  FlipHorizontal,
  FlipVertical,
  FolderOpen,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { AppWindowProps } from "@/lib/os-types";
import {
  getDownloadUrl,
  uploadFileToFs,
} from "@/lib/fs-client";
import { RemoteFilePicker } from "@/components/os/RemoteFilePicker";

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function PhotoEditorApp({
  desktopCode,
  theme,
  payload,
}: AppWindowProps) {
  const initialPath =
    typeof payload?.filePath === "string" ? payload.filePath : null;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const baseImageRef = useRef<HTMLCanvasElement | null>(null);
  const originalImageRef = useRef<HTMLCanvasElement | null>(null);

  const [filename, setFilename] = useState<string>("duzenlenen-gorsel.png");
  const [hasImage, setHasImage] = useState<boolean>(false);
  const [imgSize, setImgSize] = useState<{ w: number; h: number }>({
    w: 0,
    h: 0,
  });

  // Adjustments
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [invert, setInvert] = useState(0);
  const [blur, setBlur] = useState(0);

  // Crop mode
  const [cropMode, setCropMode] = useState(false);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const cropStartRef = useRef<{ x: number; y: number } | null>(null);

  const [showPicker, setShowPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string>(
    "Fotoğraf açın veya örnek görsel oluşturun."
  );
  const [error, setError] = useState<string | null>(null);

  const buildFilterString = useCallback(() => {
    return [
      `brightness(${brightness}%)`,
      `contrast(${contrast}%)`,
      `saturate(${saturate}%)`,
      `grayscale(${grayscale}%)`,
      `sepia(${sepia}%)`,
      `invert(${invert}%)`,
      `blur(${blur}px)`,
    ].join(" ");
  }, [brightness, contrast, saturate, grayscale, sepia, invert, blur]);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const base = baseImageRef.current;
    if (!canvas || !base) return;
    canvas.width = base.width;
    canvas.height = base.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.filter = buildFilterString();
    ctx.drawImage(base, 0, 0);
    ctx.filter = "none";

    if (cropMode && cropRect && Math.abs(cropRect.w) > 4 && Math.abs(cropRect.h) > 4) {
      const rx = cropRect.w >= 0 ? cropRect.x : cropRect.x + cropRect.w;
      const ry = cropRect.h >= 0 ? cropRect.y : cropRect.y + cropRect.h;
      const rw = Math.abs(cropRect.w);
      const rh = Math.abs(cropRect.h);

      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.clearRect(rx, ry, rw, rh);
      ctx.filter = buildFilterString();
      ctx.drawImage(base, rx, ry, rw, rh, rx, ry, rw, rh);
      ctx.filter = "none";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = Math.max(2, Math.round(canvas.width / 300));
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.restore();
    }
  }, [buildFilterString, cropMode, cropRect]);

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas, hasImage]);

  const loadFromImageElement = useCallback((img: HTMLImageElement, name: string) => {
    const off = document.createElement("canvas");
    off.width = img.naturalWidth || img.width;
    off.height = img.naturalHeight || img.height;
    const ctx = off.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0);

    const orig = document.createElement("canvas");
    orig.width = off.width;
    orig.height = off.height;
    orig.getContext("2d")?.drawImage(off, 0, 0);

    baseImageRef.current = off;
    originalImageRef.current = orig;

    setImgSize({ w: off.width, h: off.height });
    setFilename(name);
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setGrayscale(0);
    setSepia(0);
    setInvert(0);
    setBlur(0);
    setCropMode(false);
    setCropRect(null);
    setHasImage(true);
    setError(null);
    setStatus(`Yüklendi: ${name} (${off.width}×${off.height})`);
  }, []);

  const loadFromUrl = useCallback(
    (url: string, name: string) => {
      setError(null);
      setStatus("Görsel yükleniyor...");
      const img = new Image();
      img.onload = () => loadFromImageElement(img, name);
      img.onerror = () => setError("Görsel yüklenemedi.");
      img.src = url;
    },
    [loadFromImageElement]
  );

  useEffect(() => {
    if (!initialPath) return;
    let active = true;
    const name = initialPath.split("/").pop() || "gorsel.png";
    const img = new Image();
    img.onload = () => {
      if (active) loadFromImageElement(img, name);
    };
    img.onerror = () => {
      if (active) setError("Görsel yüklenemedi.");
    };
    img.src = getDownloadUrl(desktopCode, initialPath, true);
    return () => {
      active = false;
    };
  }, [desktopCode, initialPath, loadFromImageElement]);

  const handleLocalFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        loadFromUrl(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const generateSampleImage = () => {
    const off = document.createElement("canvas");
    off.width = 800;
    off.height = 500;
    const ctx = off.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 800, 500);
    grad.addColorStop(0, "#1e1b4b");
    grad.addColorStop(0.5, "#0284c7");
    grad.addColorStop(1, "#f97316");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 500);

    ctx.fillStyle = "rgba(253, 224, 71, 0.85)";
    ctx.beginPath();
    ctx.arc(620, 140, 65, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    ctx.beginPath();
    ctx.moveTo(0, 420);
    ctx.lineTo(220, 260);
    ctx.lineTo(430, 380);
    ctx.lineTo(660, 220);
    ctx.lineTo(800, 360);
    ctx.lineTo(800, 500);
    ctx.lineTo(0, 500);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("BulutOS Stüdyo", 40, 72);

    const img = new Image();
    img.onload = () => loadFromImageElement(img, "ornek-manzara.png");
    img.src = off.toDataURL("image/png");
  };

  const rotate90 = (dir: "left" | "right") => {
    const base = baseImageRef.current;
    if (!base) return;
    const next = document.createElement("canvas");
    next.width = base.height;
    next.height = base.width;
    const ctx = next.getContext("2d");
    if (!ctx) return;
    ctx.translate(next.width / 2, next.height / 2);
    ctx.rotate((dir === "right" ? 90 : -90) * (Math.PI / 180));
    ctx.drawImage(base, -base.width / 2, -base.height / 2);
    baseImageRef.current = next;
    setImgSize({ w: next.width, h: next.height });
    setCropRect(null);
    redrawCanvas();
  };

  const flip = (axis: "h" | "v") => {
    const base = baseImageRef.current;
    if (!base) return;
    const next = document.createElement("canvas");
    next.width = base.width;
    next.height = base.height;
    const ctx = next.getContext("2d");
    if (!ctx) return;
    ctx.translate(axis === "h" ? next.width : 0, axis === "v" ? next.height : 0);
    ctx.scale(axis === "h" ? -1 : 1, axis === "v" ? -1 : 1);
    ctx.drawImage(base, 0, 0);
    baseImageRef.current = next;
    redrawCanvas();
  };

  const applyCrop = () => {
    const base = baseImageRef.current;
    if (!base || !cropRect) return;
    const rx = Math.max(
      0,
      Math.round(cropRect.w >= 0 ? cropRect.x : cropRect.x + cropRect.w)
    );
    const ry = Math.max(
      0,
      Math.round(cropRect.h >= 0 ? cropRect.y : cropRect.y + cropRect.h)
    );
    const rw = Math.min(base.width - rx, Math.round(Math.abs(cropRect.w)));
    const rh = Math.min(base.height - ry, Math.round(Math.abs(cropRect.h)));
    if (rw < 8 || rh < 8) {
      setError("Kırpma alanı çok küçük.");
      return;
    }

    const next = document.createElement("canvas");
    next.width = rw;
    next.height = rh;
    next.getContext("2d")?.drawImage(base, rx, ry, rw, rh, 0, 0, rw, rh);
    baseImageRef.current = next;
    setImgSize({ w: rw, h: rh });
    setCropMode(false);
    setCropRect(null);
    setStatus(`Kırpıldı: ${rw}×${rh}`);
    redrawCanvas();
  };

  const resetAll = () => {
    const orig = originalImageRef.current;
    if (!orig) return;
    const copy = document.createElement("canvas");
    copy.width = orig.width;
    copy.height = orig.height;
    copy.getContext("2d")?.drawImage(orig, 0, 0);
    baseImageRef.current = copy;
    setImgSize({ w: copy.width, h: copy.height });
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setGrayscale(0);
    setSepia(0);
    setInvert(0);
    setBlur(0);
    setCropMode(false);
    setCropRect(null);
    setStatus("Orijinal duruma sıfırlandı.");
    redrawCanvas();
  };

  const renderExportBlob = async (): Promise<{ blob: Blob; outName: string }> => {
    const base = baseImageRef.current;
    if (!base) throw new Error("Önce bir görsel açın.");
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = base.width;
    exportCanvas.height = base.height;
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) throw new Error("Canvas bağlamı oluşturulamadı.");
    ctx.filter = buildFilterString();
    ctx.drawImage(base, 0, 0);

    const blob = await new Promise<Blob | null>((resolve) =>
      exportCanvas.toBlob(resolve, "image/png", 0.92)
    );
    if (!blob) throw new Error("Görsel dışa aktarılamadı.");

    const cleanBase = filename.replace(/\.[^.]+$/, "");
    return { blob, outName: `${cleanBase}-duzenli.png` };
  };

  const handleDownloadLocal = async () => {
    try {
      const { blob, outName } = await renderExportBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus(`İndirildi: ${outName}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "İndirme hatası.");
    }
  };

  const handleSaveToCloud = async () => {
    setBusy(true);
    setError(null);
    try {
      const { blob, outName } = await renderExportBlob();
      const res = await uploadFileToFs(desktopCode, "Resimler", blob, outName);
      setStatus(`Buluta kaydedildi: ${res.entry.path}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Buluta kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: Math.max(0, Math.min(canvas.width, (e.clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(canvas.height, (e.clientY - rect.top) * scaleY)),
    };
  };

  const isDark = theme === "dark";

  return (
    <div
      className={`relative flex flex-col h-full text-xs ${
        isDark ? "bg-slate-900 text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Top Toolbar */}
      <div
        className={`flex flex-wrap items-center gap-1.5 px-3 py-2 border-b ${
          isDark
            ? "border-slate-800 bg-slate-900"
            : "border-slate-200 bg-white"
        }`}
      >
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium cursor-pointer"
        >
          <Upload size={14} />
          Bilgisayardan Aç
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleLocalFile(f);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => setShowPicker(true)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
            isDark
              ? "bg-slate-800 hover:bg-slate-700"
              : "bg-slate-200 hover:bg-slate-300"
          }`}
        >
          <FolderOpen size={14} />
          Buluttan Aç
        </button>
        <button
          type="button"
          onClick={generateSampleImage}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
            isDark
              ? "bg-slate-800 hover:bg-slate-700"
              : "bg-slate-200 hover:bg-slate-300"
          }`}
        >
          <Sparkles size={14} />
          Örnek Görsel
        </button>

        {hasImage && (
          <>
            <div className="h-4 w-px bg-slate-500/30 mx-1" />
            <button
              type="button"
              onClick={handleDownloadLocal}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium cursor-pointer"
            >
              <Download size={14} />
              İndir
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveToCloud}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer disabled:opacity-50"
            >
              <Save size={14} />
              Resimler&apos;e Kaydet
            </button>
          </>
        )}
      </div>

      {error && (
        <div className="flex items-center justify-between px-3 py-1.5 bg-rose-500/15 text-rose-400 border-b border-rose-500/30">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)}>
            <X size={13} />
          </button>
        </div>
      )}

      {/* Workspace */}
      <div className="flex-1 flex min-h-0">
        {/* Canvas Area */}
        <div
          className={`flex-1 flex items-center justify-center p-4 overflow-hidden ${
            isDark ? "bg-slate-950/80" : "bg-slate-200/70"
          }`}
        >
          {!hasImage ? (
            <div className="text-center max-w-xs space-y-2 opacity-65">
              <p className="font-semibold text-sm">
                Tarayıcı İçi Fotoğraf Editörü
              </p>
              <p>
                Tüm işlemler HTML5 Canvas API ile cihazınızda yapılır. Görsel
                sunucuya yalnızca &ldquo;Resimler&apos;e Kaydet&rdquo;
                dediğinizde yüklenir.
              </p>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                if (!cropMode) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                const pt = getCanvasPoint(e);
                cropStartRef.current = pt;
                setCropRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
              }}
              onPointerMove={(e) => {
                if (!cropMode || !cropStartRef.current) return;
                const pt = getCanvasPoint(e);
                setCropRect({
                  x: cropStartRef.current.x,
                  y: cropStartRef.current.y,
                  w: pt.x - cropStartRef.current.x,
                  h: pt.y - cropStartRef.current.y,
                });
              }}
              onPointerUp={() => {
                cropStartRef.current = null;
              }}
              className={`max-w-full max-h-full object-contain rounded-lg shadow-2xl border border-slate-500/20 ${
                cropMode ? "cursor-crosshair" : ""
              }`}
            />
          )}
        </div>

        {/* Right Controls */}
        <aside
          className={`w-60 shrink-0 border-l overflow-y-auto os-scroll p-3 space-y-3 ${
            isDark
              ? "border-slate-800 bg-slate-900"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="font-semibold uppercase tracking-wider text-[10px] opacity-60">
            Dönüştür & Kırp
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!hasImage}
              onClick={() => rotate90("left")}
              className={`flex items-center justify-center gap-1 py-1.5 rounded-lg border disabled:opacity-40 cursor-pointer ${
                isDark
                  ? "border-slate-700 hover:bg-slate-800"
                  : "border-slate-200 hover:bg-slate-100"
              }`}
            >
              <RotateCcw size={13} />
              -90°
            </button>
            <button
              type="button"
              disabled={!hasImage}
              onClick={() => rotate90("right")}
              className={`flex items-center justify-center gap-1 py-1.5 rounded-lg border disabled:opacity-40 cursor-pointer ${
                isDark
                  ? "border-slate-700 hover:bg-slate-800"
                  : "border-slate-200 hover:bg-slate-100"
              }`}
            >
              <RotateCw size={13} />
              +90°
            </button>
            <button
              type="button"
              disabled={!hasImage}
              onClick={() => flip("h")}
              className={`flex items-center justify-center gap-1 py-1.5 rounded-lg border disabled:opacity-40 cursor-pointer ${
                isDark
                  ? "border-slate-700 hover:bg-slate-800"
                  : "border-slate-200 hover:bg-slate-100"
              }`}
            >
              <FlipHorizontal size={13} />
              Yatay
            </button>
            <button
              type="button"
              disabled={!hasImage}
              onClick={() => flip("v")}
              className={`flex items-center justify-center gap-1 py-1.5 rounded-lg border disabled:opacity-40 cursor-pointer ${
                isDark
                  ? "border-slate-700 hover:bg-slate-800"
                  : "border-slate-200 hover:bg-slate-100"
              }`}
            >
              <FlipVertical size={13} />
              Dikey
            </button>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              disabled={!hasImage}
              onClick={() => {
                setCropMode((m) => !m);
                setCropRect(null);
              }}
              className={`w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg font-medium border disabled:opacity-40 cursor-pointer ${
                cropMode
                  ? "bg-sky-600 text-white border-sky-500"
                  : isDark
                  ? "border-slate-700 hover:bg-slate-800"
                  : "border-slate-200 hover:bg-slate-100"
              }`}
            >
              <Crop size={13} />
              {cropMode ? "Kırpma Modu Aktif" : "Kırpma Alanı Seç"}
            </button>
            {cropMode && cropRect && Math.abs(cropRect.w) > 8 && (
              <button
                type="button"
                onClick={applyCrop}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium cursor-pointer"
              >
                <Check size={13} />
                Kırpmayı Uygula
              </button>
            )}
          </div>

          <div className="h-px bg-slate-500/20" />
          <div className="font-semibold uppercase tracking-wider text-[10px] opacity-60">
            Renk & Filtreler
          </div>

          {[
            {
              label: "Parlaklık",
              val: brightness,
              min: 20,
              max: 200,
              unit: "%",
              set: setBrightness,
            },
            {
              label: "Kontrast",
              val: contrast,
              min: 20,
              max: 200,
              unit: "%",
              set: setContrast,
            },
            {
              label: "Doygunluk",
              val: saturate,
              min: 0,
              max: 250,
              unit: "%",
              set: setSaturate,
            },
            {
              label: "Bulanıklık",
              val: blur,
              min: 0,
              max: 12,
              unit: "px",
              set: setBlur,
            },
          ].map((ctrl) => (
            <label key={ctrl.label} className="block space-y-1">
              <div className="flex justify-between">
                <span>{ctrl.label}</span>
                <span className="font-mono opacity-70">
                  {ctrl.val}
                  {ctrl.unit}
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                value={ctrl.val}
                disabled={!hasImage}
                onChange={(e) => ctrl.set(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </label>
          ))}

          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <button
              type="button"
              disabled={!hasImage}
              onClick={() => setGrayscale((g) => (g === 100 ? 0 : 100))}
              className={`py-1.5 rounded-lg border disabled:opacity-40 cursor-pointer ${
                grayscale === 100
                  ? "bg-indigo-600 text-white border-indigo-500"
                  : isDark
                  ? "border-slate-700 hover:bg-slate-800"
                  : "border-slate-200 hover:bg-slate-100"
              }`}
            >
              Siyah-Beyaz
            </button>
            <button
              type="button"
              disabled={!hasImage}
              onClick={() => setSepia((s) => (s === 100 ? 0 : 100))}
              className={`py-1.5 rounded-lg border disabled:opacity-40 cursor-pointer ${
                sepia === 100
                  ? "bg-indigo-600 text-white border-indigo-500"
                  : isDark
                  ? "border-slate-700 hover:bg-slate-800"
                  : "border-slate-200 hover:bg-slate-100"
              }`}
            >
              Sepya
            </button>
            <button
              type="button"
              disabled={!hasImage}
              onClick={() => setInvert((i) => (i === 100 ? 0 : 100))}
              className={`py-1.5 rounded-lg border disabled:opacity-40 cursor-pointer ${
                invert === 100
                  ? "bg-indigo-600 text-white border-indigo-500"
                  : isDark
                  ? "border-slate-700 hover:bg-slate-800"
                  : "border-slate-200 hover:bg-slate-100"
              }`}
            >
              Negatif
            </button>
            <button
              type="button"
              disabled={!hasImage}
              onClick={resetAll}
              className={`py-1.5 rounded-lg border disabled:opacity-40 cursor-pointer ${
                isDark
                  ? "border-slate-700 hover:bg-slate-800 text-amber-300"
                  : "border-slate-200 hover:bg-slate-100 text-amber-700"
              }`}
            >
              Sıfırla
            </button>
          </div>
        </aside>
      </div>

      {/* Footer */}
      <div
        className={`flex items-center justify-between px-3 py-1.5 border-t text-[11px] opacity-75 ${
          isDark ? "border-slate-800" : "border-slate-200"
        }`}
      >
        <span>{status}</span>
        {hasImage && (
          <span className="font-mono">
            {imgSize.w} × {imgSize.h} px
          </span>
        )}
      </div>

      {showPicker && (
        <RemoteFilePicker
          desktopCode={desktopCode}
          theme={theme}
          initialFolder="Resimler"
          acceptExtensions={[".png", ".jpg", ".jpeg", ".webp", ".gif"]}
          title="Fotoğraf Editörü — Buluttan Görsel Aç"
          onSelect={(entry) => {
            setShowPicker(false);
            loadFromUrl(
              getDownloadUrl(desktopCode, entry.path, true),
              entry.name
            );
          }}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
}
