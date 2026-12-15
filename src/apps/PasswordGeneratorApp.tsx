"use client";

import React, { useState } from "react";
import { Check, Copy, RefreshCw, ShieldCheck } from "lucide-react";
import { AppWindowProps } from "@/lib/os-types";

function generateSecurePassword(
  length: number,
  opts: { upper: boolean; lower: boolean; digits: boolean; symbols: boolean }
): string {
  const pools: string[] = [];
  if (opts.upper) pools.push("ABCDEFGHJKLMNPQRSTUVWXYZ");
  if (opts.lower) pools.push("abcdefghijkmnopqrstuvwxyz");
  if (opts.digits) pools.push("23456789");
  if (opts.symbols) pools.push("!@#$%^&*()-_=+[]{}:;,.?");

  if (pools.length === 0) return "";
  const combined = pools.join("");
  const randomVals = new Uint32Array(length);
  crypto.getRandomValues(randomVals);

  const chars: string[] = [];
  // Ensure at least one character from each selected pool
  for (let i = 0; i < pools.length && i < length; i++) {
    const pool = pools[i];
    chars.push(pool[randomVals[i] % pool.length]);
  }
  for (let i = chars.length; i < length; i++) {
    chars.push(combined[randomVals[i] % combined.length]);
  }
  // Shuffle using Fisher-Yates with crypto randomness
  const shuffleVals = new Uint32Array(chars.length);
  crypto.getRandomValues(shuffleVals);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = shuffleVals[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export function PasswordGeneratorApp({ theme }: AppWindowProps) {
  const [length, setLength] = useState(16);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [password, setPassword] = useState(() =>
    generateSecurePassword(16, {
      upper: true,
      lower: true,
      digits: true,
      symbols: true,
    })
  );
  const [copied, setCopied] = useState(false);

  const updateAndRegenerate = (
    nextLength: number,
    nextOpts: { upper: boolean; lower: boolean; digits: boolean; symbols: boolean }
  ) => {
    setPassword(generateSecurePassword(nextLength, nextOpts));
    setCopied(false);
  };

  const regenerate = () => {
    updateAndRegenerate(length, { upper, lower, digits, symbols });
  };

  const copyToClipboard = async () => {
    if (!password) return;
    await navigator.clipboard.writeText(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const activePools = [upper, lower, digits, symbols].filter(Boolean).length;
  const strength =
    !password || activePools === 0
      ? { label: "Geçersiz", color: "bg-slate-500", pct: 0 }
      : length >= 16 && activePools >= 3
      ? { label: "Çok Güçlü", color: "bg-emerald-500", pct: 100 }
      : length >= 12 && activePools >= 2
      ? { label: "Güçlü", color: "bg-sky-500", pct: 75 }
      : length >= 8
      ? { label: "Orta", color: "bg-amber-500", pct: 50 }
      : { label: "Zayıf", color: "bg-rose-500", pct: 25 };

  const isDark = theme === "dark";

  return (
    <div
      className={`flex flex-col h-full p-4 gap-4 text-xs ${
        isDark ? "bg-slate-900 text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      <div
        className={`rounded-2xl p-3.5 border space-y-2 ${
          isDark
            ? "bg-slate-950 border-slate-800"
            : "bg-white border-slate-200"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="font-mono text-base font-bold break-all select-text">
            {password || "En az bir karakter türü seçin"}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={regenerate}
              title="Yeniden Üret"
              className={`p-2 rounded-xl transition cursor-pointer ${
                isDark
                  ? "bg-slate-800 hover:bg-slate-700"
                  : "bg-slate-100 hover:bg-slate-200"
              }`}
            >
              <RefreshCw size={15} />
            </button>
            <button
              type="button"
              onClick={copyToClipboard}
              disabled={!password}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer disabled:opacity-40"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Kopyalandı" : "Kopyala"}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <ShieldCheck size={14} className="opacity-70" />
          <div className="flex-1 h-1.5 rounded-full bg-slate-700/30 overflow-hidden">
            <div
              className={`h-full transition-all ${strength.color}`}
              style={{ width: `${strength.pct}%` }}
            />
          </div>
          <span className="font-semibold">{strength.label}</span>
        </div>
      </div>

      <div className="space-y-3">
        <label className="block space-y-1.5">
          <div className="flex justify-between font-medium">
            <span>Parola Uzunluğu</span>
            <span className="font-mono font-bold text-indigo-400">
              {length} karakter
            </span>
          </div>
          <input
            type="range"
            min={6}
            max={48}
            value={length}
            onChange={(e) => {
              const nextLen = Number(e.target.value);
              setLength(nextLen);
              updateAndRegenerate(nextLen, { upper, lower, digits, symbols });
            }}
            className="w-full accent-indigo-500"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          {[
            { key: "upper" as const, label: "Büyük Harf (A-Z)", val: upper, set: setUpper },
            { key: "lower" as const, label: "Küçük Harf (a-z)", val: lower, set: setLower },
            { key: "digits" as const, label: "Rakamlar (0-9)", val: digits, set: setDigits },
            { key: "symbols" as const, label: "Özel Semboller (!@#)", val: symbols, set: setSymbols },
          ].map((opt) => (
            <label
              key={opt.label}
              className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                isDark
                  ? "border-slate-800 bg-slate-950/50 hover:bg-slate-800/60"
                  : "border-slate-200 bg-white hover:bg-slate-100"
              }`}
            >
              <input
                type="checkbox"
                checked={opt.val}
                onChange={(e) => {
                  const checked = e.target.checked;
                  opt.set(checked);
                  const nextOpts = {
                    upper,
                    lower,
                    digits,
                    symbols,
                    [opt.key]: checked,
                  };
                  updateAndRegenerate(length, nextOpts);
                }}
                className="accent-indigo-500 w-4 h-4"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="mt-auto text-[11px] opacity-60">
        Parolalar tamamen tarayıcınızda <code>crypto.getRandomValues()</code>{" "}
        ile üretilir; sunucuya gönderilmez.
      </div>
    </div>
  );
}
