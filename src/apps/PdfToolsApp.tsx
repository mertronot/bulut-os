"use client";

import React, { useEffect, useRef, useState } from "react";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import {
  ArrowDown,
  ArrowUp,
  Download,
  FilePlus2,
  FolderOpen,
  Layers,
  Save,
  Scissors,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AppWindowProps, formatBytes } from "@/lib/os-types";
import { readBufferFromFs, uploadFileToFs } from "@/lib/fs-client";
import { RemoteFilePicker } from "@/components/os/RemoteFilePicker";

interface LoadedPdf {
  id: string;
  name: string;
  bytes: Uint8Array;
  pageCount: number;
}

function parsePageRange(input: string, maxPages: number): number[] {
  const tokens = input
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (tokens.length === 0) {
    throw new Error("En az bir sayfa veya aralık girin (ör. 1-3, 5).");
  }
  const indices = new Set<number>();
  for (const token of tokens) {
    if (token.includes("-")) {
      const [aStr, bStr] = token.split("-").map((s) => s.trim());
      const a = Number(aStr);
      const b = Number(bStr);
      if (
        !Number.isInteger(a) ||
        !Number.isInteger(b) ||
        a < 1 ||
        b < a ||
        b > maxPages
      ) {
        throw new Error(
          `Geçersiz aralık "${token}". Geçerli sayfa aralığı: 1–${maxPages}.`
        );
      }
      for (let p = a; p <= b; p++) indices.add(p - 1);
    } else {
      const p = Number(token);
      if (!Number.isInteger(p) || p < 1 || p > maxPages) {
        throw new Error(
          `Geçersiz sayfa numarası "${token}". Geçerli sayfa aralığı: 1–${maxPages}.`
        );
      }
      indices.add(p - 1);
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}

export function PdfToolsApp({ desktopCode, theme, payload }: AppWindowProps) {
  const initialPath =
    typeof payload?.filePath === "string" ? payload.filePath : null;

  const [mode, setMode] = useState<"merge" | "split">("merge");
  const [mergeList, setMergeList] = useState<LoadedPdf[]>([]);
  const [splitTarget, setSplitTarget] = useState<LoadedPdf | null>(null);
  const [pageRange, setPageRange] = useState<string>("1");
  const [outputName, setOutputName] = useState<string>("birlestirilmis.pdf");
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState<string>("cikti.pdf");
  const [resultPages, setResultPages] = useState<number>(0);

  const [showPicker, setShowPicker] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>(
    "Tüm PDF işlemleri pdf-lib ile doğrudan tarayıcıda yapılır."
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  const addPdfBytes = async (bytes: Uint8Array, name: string, targetMode: "merge" | "split") => {
    const doc = await PDFDocument.load(bytes);
    const item: LoadedPdf = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      bytes,
      pageCount: doc.getPageCount(),
    };
    if (targetMode === "merge") {
      setMergeList((prev) => [...prev, item]);
      setStatus(`Eklendi: ${name} (${item.pageCount} sayfa)`);
    } else {
      setSplitTarget(item);
      setPageRange(item.pageCount > 1 ? `1-${Math.min(2, item.pageCount)}` : "1");
      setOutputName(name.replace(/\.pdf$/i, "") + "-bolum.pdf");
      setStatus(`Yüklendi: ${name} (${item.pageCount} sayfa)`);
    }
    setResultBytes(null);
  };

  useEffect(() => {
    if (!initialPath) return;
    const name = initialPath.split("/").pop() || "belge.pdf";
    readBufferFromFs(desktopCode, initialPath)
      .then((buf) => addPdfBytes(new Uint8Array(buf), name, "merge"))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "PDF açılamadı.")
      );
  }, [desktopCode, initialPath]);

  const handleLocalFiles = async (files: FileList) => {
    setError(null);
    for (const f of Array.from(files)) {
      try {
        const buf = await f.arrayBuffer();
        await addPdfBytes(new Uint8Array(buf), f.name, mode);
      } catch (err) {
        setError(
          `"${f.name}" geçerli bir PDF değil veya şifreli: ${
            err instanceof Error ? err.message : ""
          }`
        );
      }
    }
  };

  const createSamplePdf = async () => {
    setError(null);
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const colors = [
      rgb(0.15, 0.35, 0.78),
      rgb(0.06, 0.52, 0.45),
      rgb(0.58, 0.22, 0.65),
    ];
    for (let i = 0; i < 3; i++) {
      const page = doc.addPage([595, 842]);
      page.drawRectangle({
        x: 40,
        y: 720,
        width: 515,
        height: 80,
        color: colors[i],
      });
      page.drawText(`BulutOS Ornek PDF - Sayfa ${i + 1}`, {
        x: 60,
        y: 752,
        size: 22,
        font,
        color: rgb(1, 1, 1),
      });
      page.drawText(
        "Bu ornek belge tarayici icinde pdf-lib ile olusturulmustur.",
        {
          x: 60,
          y: 660,
          size: 13,
          font,
          color: rgb(0.2, 0.25, 0.35),
        }
      );
    }
    const bytes = await doc.save();
    const idx = mergeList.length + 1;
    await addPdfBytes(bytes, `ornek-belge-${idx}.pdf`, mode);
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= mergeList.length) return;
    setMergeList((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleMerge = async () => {
    if (mergeList.length < 2) {
      setError("Birleştirmek için en az 2 PDF ekleyin.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const merged = await PDFDocument.create();
      for (const item of mergeList) {
        const src = await PDFDocument.load(item.bytes);
        const copied = await merged.copyPages(src, src.getPageIndices());
        for (const p of copied) merged.addPage(p);
      }
      const bytes = await merged.save();
      const outFile = outputName.trim().endsWith(".pdf")
        ? outputName.trim()
        : `${outputName.trim() || "birlestirilmis"}.pdf`;
      setResultBytes(bytes);
      setResultName(outFile);
      setResultPages(merged.getPageCount());
      setStatus(
        `Birleştirme tamamlandı: ${merged.getPageCount()} sayfa (${formatBytes(
          bytes.length
        )})`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF birleştirilemedi.");
    } finally {
      setBusy(false);
    }
  };

  const handleSplit = async () => {
    if (!splitTarget) {
      setError("Önce bölünecek bir PDF seçin.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const indices = parsePageRange(pageRange, splitTarget.pageCount);
      const src = await PDFDocument.load(splitTarget.bytes);
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, indices);
      for (const p of copied) out.addPage(p);

      const bytes = await out.save();
      const outFile = outputName.trim().endsWith(".pdf")
        ? outputName.trim()
        : `${outputName.trim() || "bolunmus"}.pdf`;
      setResultBytes(bytes);
      setResultName(outFile);
      setResultPages(out.getPageCount());
      setStatus(
        `Sayfa çıkarma tamamlandı: ${out.getPageCount()} sayfa (${formatBytes(
          bytes.length
        )})`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF bölünemedi.");
    } finally {
      setBusy(false);
    }
  };

  const downloadResult = () => {
    if (!resultBytes) return;
    const blob = new Blob([new Uint8Array(resultBytes)], {
      type: "application/pdf",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = resultName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const saveResultToCloud = async () => {
    if (!resultBytes) return;
    setBusy(true);
    setError(null);
    try {
      const blob = new Blob([new Uint8Array(resultBytes)], {
        type: "application/pdf",
      });
      const res = await uploadFileToFs(
        desktopCode,
        "Belgeler",
        blob,
        resultName
      );
      setStatus(`Buluta kaydedildi: ${res.entry.path}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Buluta kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  };

  const isDark = theme === "dark";

  return (
    <div
      className={`relative flex flex-col h-full text-xs ${
        isDark ? "bg-slate-900 text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Mode Switch & Sources */}
      <div
        className={`flex flex-wrap items-center gap-2 px-3 py-2 border-b ${
          isDark
            ? "border-slate-800 bg-slate-900"
            : "border-slate-200 bg-white"
        }`}
      >
        <div
          className={`flex p-0.5 rounded-lg ${
            isDark ? "bg-slate-950" : "bg-slate-200"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setMode("merge");
              setOutputName("birlestirilmis.pdf");
              setResultBytes(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition cursor-pointer ${
              mode === "merge"
                ? "bg-indigo-600 text-white"
                : "opacity-70 hover:opacity-100"
            }`}
          >
            <Layers size={13} />
            PDF Birleştir
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("split");
              setOutputName("ayrilmis-sayfalar.pdf");
              setResultBytes(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition cursor-pointer ${
              mode === "split"
                ? "bg-indigo-600 text-white"
                : "opacity-70 hover:opacity-100"
            }`}
          >
            <Scissors size={13} />
            PDF Böl / Sayfa Çıkar
          </button>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium cursor-pointer"
        >
          <Upload size={13} />
          Bilgisayardan PDF Ekle
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple={mode === "merge"}
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) handleLocalFiles(e.target.files);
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
          <FolderOpen size={13} />
          Buluttan Aç
        </button>

        <button
          type="button"
          onClick={createSamplePdf}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
            isDark
              ? "bg-slate-800 hover:bg-slate-700"
              : "bg-slate-200 hover:bg-slate-300"
          }`}
        >
          <FilePlus2 size={13} />
          Örnek PDF
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between px-3 py-1.5 bg-rose-500/15 text-rose-400 border-b border-rose-500/30">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)}>
            <X size={13} />
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-3">
        {mode === "merge" ? (
          <div className="space-y-3">
            <div
              className={`rounded-xl border p-3 ${
                isDark
                  ? "border-slate-800 bg-slate-950/50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="font-semibold mb-2">
                Birleştirilecek PDF Sırası ({mergeList.length} dosya)
              </div>
              {mergeList.length === 0 ? (
                <div className="py-8 text-center opacity-60">
                  Yukarıdan en az 2 PDF ekleyin (bilgisayardan, buluttan veya
                  &ldquo;Örnek PDF&rdquo; ile).
                </div>
              ) : (
                <div className="space-y-1.5">
                  {mergeList.map((item, idx) => (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border ${
                        isDark
                          ? "border-slate-800 bg-slate-900"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-medium truncate">
                          {idx + 1}. {item.name}
                        </div>
                        <div className="text-[11px] opacity-60">
                          {item.pageCount} sayfa •{" "}
                          {formatBytes(item.bytes.length)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveItem(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-slate-500/20 disabled:opacity-30"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, 1)}
                          disabled={idx === mergeList.length - 1}
                          className="p-1 rounded hover:bg-slate-500/20 disabled:opacity-30"
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMergeList((prev) =>
                              prev.filter((x) => x.id !== item.id)
                            )
                          }
                          className="p-1 rounded hover:bg-rose-500/20 text-rose-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2">
                <span>Çıktı adı:</span>
                <input
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                    isDark
                      ? "bg-slate-950 border-slate-700"
                      : "bg-white border-slate-300"
                  }`}
                />
              </label>
              <button
                type="button"
                disabled={busy || mergeList.length < 2}
                onClick={handleMerge}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium disabled:opacity-40 cursor-pointer"
              >
                PDF&apos;leri Birleştir
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div
              className={`rounded-xl border p-3 ${
                isDark
                  ? "border-slate-800 bg-slate-950/50"
                  : "border-slate-200 bg-white"
              }`}
            >
              {!splitTarget ? (
                <div className="py-8 text-center opacity-60">
                  Bölmek için yukarıdan bir PDF açın.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-sm">
                        {splitTarget.name}
                      </div>
                      <div className="opacity-65">
                        Toplam {splitTarget.pageCount} sayfa •{" "}
                        {formatBytes(splitTarget.bytes.length)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSplitTarget(null)}
                      className="text-rose-400 hover:underline"
                    >
                      Değiştir
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="font-medium">
                        Çıkarılacak Sayfa Aralığı (örn: 1-2, 4)
                      </span>
                      <input
                        value={pageRange}
                        onChange={(e) => setPageRange(e.target.value)}
                        className={`w-full px-2.5 py-1.5 rounded-lg border outline-none font-mono ${
                          isDark
                            ? "bg-slate-950 border-slate-700"
                            : "bg-white border-slate-300"
                        }`}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="font-medium">Çıktı Dosya Adı</span>
                      <input
                        value={outputName}
                        onChange={(e) => setOutputName(e.target.value)}
                        className={`w-full px-2.5 py-1.5 rounded-lg border outline-none ${
                          isDark
                            ? "bg-slate-950 border-slate-700"
                            : "bg-white border-slate-300"
                        }`}
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSplit}
                    className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium disabled:opacity-40 cursor-pointer"
                  >
                    Sayfaları Ayır
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Result Box */}
        {resultBytes && (
          <div
            className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3 ${
              isDark
                ? "border-emerald-500/40 bg-emerald-950/25"
                : "border-emerald-300 bg-emerald-50"
            }`}
          >
            <div>
              <div className="font-semibold text-emerald-400">
                Hazır: {resultName}
              </div>
              <div className="text-[11px] opacity-75">
                {resultPages} sayfa • {formatBytes(resultBytes.length)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={downloadResult}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium cursor-pointer"
              >
                <Download size={13} />
                İndir
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={saveResultToCloud}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer disabled:opacity-50"
              >
                <Save size={13} />
                Belgeler&apos;e Kaydet
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        className={`px-3 py-1.5 border-t text-[11px] opacity-75 ${
          isDark ? "border-slate-800" : "border-slate-200"
        }`}
      >
        {status}
      </div>

      {showPicker && (
        <RemoteFilePicker
          desktopCode={desktopCode}
          theme={theme}
          initialFolder="Belgeler"
          acceptExtensions={[".pdf"]}
          title="PDF Araçları — Buluttan PDF Seç"
          onSelect={async (entry) => {
            setShowPicker(false);
            try {
              const buf = await readBufferFromFs(desktopCode, entry.path);
              await addPdfBytes(new Uint8Array(buf), entry.name, mode);
            } catch (err) {
              setError(
                err instanceof Error ? err.message : "PDF yüklenemedi."
              );
            }
          }}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
}
