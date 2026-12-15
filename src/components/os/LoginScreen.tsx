"use client";

import React, { useState } from "react";
import { ArrowRight, Cloud, Maximize2, Minimize2, ShieldAlert } from "lucide-react";
import { BulutLogo } from "./BulutLogo";
import { validateDesktopCodeClient } from "@/lib/os-types";

interface LoginScreenProps {
  onConnect: (code: string) => Promise<void>;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function LoginScreen({
  onConnect,
  isFullscreen,
  onToggleFullscreen,
}: LoginScreenProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateDesktopCodeClient(code);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onConnect(code.trim());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Masaüstüne bağlanılamadı."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center p-6 text-white"
      style={{
        background:
          "radial-gradient(circle at 22% 24%, rgba(125, 211, 252, 0.5) 0%, transparent 48%), radial-gradient(circle at 80% 74%, rgba(167, 139, 250, 0.45) 0%, transparent 52%), linear-gradient(145deg, #0c4a6e 0%, #0284c7 46%, #4338ca 100%)",
      }}
    >
      <button
        type="button"
        onClick={onToggleFullscreen}
        title={isFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran"}
        className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/18 hover:bg-white/28 backdrop-blur-xl border border-white/30 text-xs font-medium transition cursor-pointer"
      >
        {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        {isFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran"}
      </button>

      <div className="w-full max-w-md rounded-[28px] bg-slate-950/38 backdrop-blur-3xl border border-white/28 shadow-[0_32px_80px_rgba(0,0,0,0.38)] p-7 space-y-6">
        <div className="flex items-center gap-3.5">
          <BulutLogo size={48} />
          <div>
            <h1 className="text-xl font-bold tracking-tight">BulutOS</h1>
            <p className="text-xs text-sky-100/85">
              Uzak Masaüstü Oturumuna Bağlan
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/18 p-3.5 text-xs text-sky-50/90 leading-relaxed flex gap-2.5">
          <Cloud size={18} className="text-sky-300 shrink-0 mt-0.5" />
          <div>
            Üyelik gerekmez. 3–20 karakterli bir <strong>masaüstü kodu</strong>{" "}
            girin; dosyalarınız, duvar kağıdınız ve temanız bu kodla bulutta
            saklanır. Başka bir tarayıcıdan aynı kodla girerek masaüstünüze
            kaldığınız yerden devam edebilirsiniz.
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="desktop-code-input"
              className="block text-xs font-semibold text-white/95"
            >
              Masaüstü Kodu
            </label>
            <input
              id="desktop-code-input"
              autoFocus
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Örn: ahmet42"
              autoComplete="off"
              className="w-full px-4 py-3 rounded-2xl bg-white/14 border border-white/25 focus:border-sky-300 focus:bg-slate-950/35 focus:ring-2 focus:ring-sky-300/30 outline-none text-sm font-mono tracking-wide text-white placeholder:text-white/50 transition"
            />
            <p className="text-[11px] text-sky-100/75">
              Yalnızca harf (a-z, A-Z) ve rakam (0-9), 3–20 karakter.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-500/25 border border-rose-300/40 p-3 text-xs text-rose-100">
              <ShieldAlert size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-r from-[#38BDF8] to-[#007AFF] hover:brightness-110 text-white font-semibold text-sm shadow-lg shadow-sky-950/40 transition cursor-pointer disabled:opacity-50"
          >
            <span>{loading ? "Masaüstü Hazırlanıyor..." : "Masaüstüne Bağlan"}</span>
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <div className="flex items-center justify-between text-[11px] text-sky-100/75 pt-1 border-t border-white/15">
          <span>Dosya sınırı: 3 MB • Toplam: 20 MB</span>
          <button
            type="button"
            onClick={() => {
              setCode("ornek42");
              setError(null);
            }}
            className="text-sky-200 hover:underline cursor-pointer font-medium"
          >
            Örnek kod: ornek42
          </button>
        </div>
      </div>
    </div>
  );
}
