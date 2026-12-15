"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, FolderOpen, Minimize2, Save, Sparkles } from "lucide-react";
import { AppWindowProps } from "@/lib/os-types";
import { readTextFromFs, saveTextToFs } from "@/lib/fs-client";
import { RemoteFilePicker } from "@/components/os/RemoteFilePicker";

const SAMPLE_JSON = `{"sistem":"BulutOS","surum":1.0,"ozellikler":["Uzak Masaüstü","Bulut Dosya Sistemi","PDF & Fotoğraf"],"ayarlar":{"tema":"koyu","kotaMB":20}}`;

export function JsonFormatterApp({
  desktopCode,
  theme,
  payload,
}: AppWindowProps) {
  const initialPath =
    typeof payload?.filePath === "string" ? payload.filePath : null;

  const [input, setInput] = useState<string>(SAMPLE_JSON);
  const [indent, setIndent] = useState<number>(2);
  const [status, setStatus] = useState<{ ok: boolean; msg: string }>({
    ok: true,
    msg: "Geçerli JSON",
  });
  const [copied, setCopied] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  const validateAndFormat = (raw: string, spaces: number, minify = false) => {
    try {
      const parsed = JSON.parse(raw);
      const formatted = minify
        ? JSON.stringify(parsed)
        : JSON.stringify(parsed, null, spaces);
      setInput(formatted);
      const keys =
        typeof parsed === "object" && parsed !== null
          ? Object.keys(parsed).length
          : 0;
      setStatus({
        ok: true,
        msg: minify
          ? `Küçültüldü (${formatted.length} karakter)`
          : `Biçimlendirildi (${keys} üst anahtar)`,
      });
    } catch (err) {
      setStatus({
        ok: false,
        msg: `JSON Hatası: ${err instanceof Error ? err.message : "Geçersiz sözdizimi"}`,
      });
    }
  };

  useEffect(() => {
    if (!initialPath) return;
    readTextFromFs(desktopCode, initialPath)
      .then((text) => {
        setInput(text);
        try {
          JSON.parse(text);
          setStatus({ ok: true, msg: `Açıldı: ${initialPath}` });
        } catch (err) {
          setStatus({
            ok: false,
            msg: `Açıldı (${initialPath}) — Sözdizimi hatası: ${
              err instanceof Error ? err.message : ""
            }`,
          });
        }
      })
      .catch((err) =>
        setStatus({
          ok: false,
          msg: err instanceof Error ? err.message : "Dosya okunamadı.",
        })
      );
  }, [desktopCode, initialPath]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(input);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleSaveCloud = async () => {
    try {
      const parsed = JSON.parse(input);
      const formatted = JSON.stringify(parsed, null, indent);
      const name = `veri-${Date.now().toString().slice(-4)}.json`;
      const res = await saveTextToFs(desktopCode, "Belgeler", name, formatted);
      setStatus({ ok: true, msg: `Buluta kaydedildi: ${res.entry.path}` });
    } catch (err) {
      setStatus({
        ok: false,
        msg: err instanceof Error ? err.message : "Kaydedilemedi.",
      });
    }
  };

  const isDark = theme === "dark";

  return (
    <div
      className={`relative flex flex-col h-full text-xs ${
        isDark ? "bg-slate-900 text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      <div
        className={`flex flex-wrap items-center gap-1.5 px-3 py-2 border-b ${
          isDark
            ? "border-slate-800 bg-slate-900"
            : "border-slate-200 bg-white"
        }`}
      >
        <button
          type="button"
          onClick={() => validateAndFormat(input, indent, false)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer"
        >
          <Sparkles size={13} />
          Biçimlendir & Doğrula
        </button>
        <button
          type="button"
          onClick={() => validateAndFormat(input, indent, true)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
            isDark
              ? "bg-slate-800 hover:bg-slate-700"
              : "bg-slate-200 hover:bg-slate-300"
          }`}
        >
          <Minimize2 size={13} />
          Küçült (Minify)
        </button>
        <select
          value={indent}
          onChange={(e) => setIndent(Number(e.target.value))}
          className={`px-2 py-1.5 rounded-lg border ${
            isDark
              ? "bg-slate-950 border-slate-700"
              : "bg-white border-slate-300"
          }`}
        >
          <option value={2}>2 Boşluk</option>
          <option value={4}>4 Boşluk</option>
        </select>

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

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
              isDark
                ? "bg-slate-800 hover:bg-slate-700"
                : "bg-slate-200 hover:bg-slate-300"
            }`}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? "Kopyalandı" : "Kopyala"}
          </button>
          <button
            type="button"
            onClick={handleSaveCloud}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium cursor-pointer"
          >
            <Save size={13} />
            Belgeler&apos;e Kaydet
          </button>
        </div>
      </div>

      <textarea
        value={input}
        onChange={(e) => {
          const val = e.target.value;
          setInput(val);
          try {
            JSON.parse(val);
            setStatus({ ok: true, msg: "Geçerli JSON" });
          } catch (err) {
            setStatus({
              ok: false,
              msg:
                err instanceof Error ? err.message : "Geçersiz JSON sözdizimi",
            });
          }
        }}
        spellCheck={false}
        className={`flex-1 w-full resize-none p-3 font-mono text-[12.5px] leading-relaxed outline-none os-scroll ${
          isDark
            ? "bg-slate-950/75 text-sky-200"
            : "bg-white text-slate-900"
        }`}
      />

      <div
        className={`px-3 py-1.5 border-t font-medium ${
          isDark ? "border-slate-800" : "border-slate-200"
        } ${status.ok ? "text-emerald-400" : "text-rose-400"}`}
      >
        {status.msg}
      </div>

      {showPicker && (
        <RemoteFilePicker
          desktopCode={desktopCode}
          theme={theme}
          acceptExtensions={[".json", ".txt"]}
          title="JSON Biçimlendirici — Buluttan Dosya Aç"
          onSelect={async (entry) => {
            setShowPicker(false);
            try {
              const text = await readTextFromFs(desktopCode, entry.path);
              setInput(text);
              JSON.parse(text);
              setStatus({ ok: true, msg: `Açıldı: ${entry.path}` });
            } catch (err) {
              setStatus({
                ok: false,
                msg:
                  err instanceof Error ? err.message : "JSON okunamadı.",
              });
            }
          }}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
}
