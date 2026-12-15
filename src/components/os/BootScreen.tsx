"use client";

import React, { useEffect, useState } from "react";
import { BulutLogo } from "./BulutLogo";

export function BootScreen({ onComplete }: { onComplete: () => void }) {
  const [progress, setProgress] = useState(15);

  useEffect(() => {
    const t1 = setTimeout(() => setProgress(55), 180);
    const t2 = setTimeout(() => setProgress(92), 450);
    const t3 = setTimeout(() => {
      setProgress(100);
      onComplete();
    }, 850);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center text-slate-100"
      style={{
        background:
          "radial-gradient(circle at 50% 35%, rgba(56, 189, 248, 0.25) 0%, transparent 55%), linear-gradient(155deg, #071929 0%, #0c3b5e 52%, #111827 100%)",
      }}
    >
      <div className="flex flex-col items-center gap-5">
        <div className="p-3.5 rounded-3xl bg-white/10 backdrop-blur-xl border border-white/25 shadow-2xl">
          <BulutLogo size={72} />
        </div>
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">BulutOS</h1>
          <p className="text-xs text-sky-200/80">
            Liquid Glass Masaüstü Başlatılıyor...
          </p>
        </div>
        <div className="w-56 h-1.5 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#38BDF8] via-[#007AFF] to-[#6366F1] transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
