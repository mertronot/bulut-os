"use client";

import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Download, Save } from "lucide-react";
import { AppWindowProps } from "@/lib/os-types";
import { uploadFileToFs } from "@/lib/fs-client";

export function QrGeneratorApp({ desktopCode, theme }: AppWindowProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [text, setText] = useState<string>("http://localhost:3000");
  const [size, setSize] = useState<number>(240);
  const [fgColor, setFgColor] = useState<string>("#0f172a");
  const [bgColor, setBgColor] = useState<string>("#ffffff");
  const [level, setLevel] = useState<"L" | "M" | "Q" | "H">("M");
  const [status, setStatus] = useState<string>("Hazır");
  const [busy, setBusy] = useState<boolean>(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const value = text.trim() || "BulutOS";
    QRCode.toCanvas(
      canvas,
      value,
      {
        width: size,
        margin: 2,
        errorCorrectionLevel: level,
        color: { dark: fgColor, light: bgColor },
      },
      (err) => {
        if (err) setStatus("QR üretilemedi.");
      }
    );
  }, [text, size, fgColor, bgColor, level]);

  const getPngBlob = (): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const canvas = canvasRef.current;
      if (!canvas) return reject(new Error("Canvas hazır değil."));
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("PNG oluşturulamadı."));
      }, "image/png");
    });
  };

  const handleDownload = async () => {
    const blob = await getPngBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "qr-kod.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatus("PNG olarak indirildi.");
  };

  const handleSaveCloud = async () => {
    setBusy(true);
    try {
      const blob = await getPngBlob();
      const name = `qr-${Date.now().toString().slice(-5)}.png`;
      const res = await uploadFileToFs(desktopCode, "Resimler", blob, name);
      setStatus(`Kaydedildi: ${res.entry.path}`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Kayıt başarısız.");
    } finally {
      setBusy(false);
    }
  };

  const isDark = theme === "dark";

  return (
    <div
      className={`flex flex-col h-full p-4 gap-3 text-xs ${
        isDark ? "bg-slate-900 text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      <div className="space-y-1">
        <label className="font-semibold block">Metin veya Bağlantı (URL)</label>
        <textarea
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="QR koda dönüştürülecek metni yazın..."
          className={`w-full rounded-xl border p-2.5 outline-none resize-none ${
            isDark
              ? "bg-slate-950 border-slate-700"
              : "bg-white border-slate-300"
          }`}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <label className="space-y-1">
          <span className="opacity-75">Boyut ({size}px)</span>
          <input
            type="range"
            min={140}
            max={340}
            step={10}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            className="w-full accent-indigo-500"
          />
        </label>
        <label className="space-y-1">
          <span className="opacity-75">Hata Düzeltme</span>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as "L" | "M" | "Q" | "H")}
            className={`w-full px-2 py-1 rounded-lg border ${
              isDark
                ? "bg-slate-950 border-slate-700"
                : "bg-white border-slate-300"
            }`}
          >
            <option value="L">Düşük (L)</option>
            <option value="M">Orta (M)</option>
            <option value="Q">Yüksek (Q)</option>
            <option value="H">Maksimum (H)</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="opacity-75 block">Ön Renk</span>
          <input
            type="color"
            value={fgColor}
            onChange={(e) => setFgColor(e.target.value)}
            className="w-full h-7 rounded cursor-pointer bg-transparent"
          />
        </label>
        <label className="space-y-1">
          <span className="opacity-75 block">Arka Plan</span>
          <input
            type="color"
            value={bgColor}
            onChange={(e) => setBgColor(e.target.value)}
            className="w-full h-7 rounded cursor-pointer bg-transparent"
          />
        </label>
      </div>

      <div
        className={`flex-1 flex items-center justify-center rounded-2xl border p-3 overflow-hidden ${
          isDark
            ? "bg-slate-950/60 border-slate-800"
            : "bg-white border-slate-200"
        }`}
      >
        <canvas
          ref={canvasRef}
          className="max-w-full max-h-full rounded-xl shadow-lg"
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="opacity-70 truncate">{status}</span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium cursor-pointer"
          >
            <Download size={13} />
            PNG İndir
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleSaveCloud}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer disabled:opacity-50"
          >
            <Save size={13} />
            Resimler&apos;e Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}
