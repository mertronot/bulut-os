"use client";

import React, { useState } from "react";
import { Delete } from "lucide-react";
import { AppWindowProps } from "@/lib/os-types";

export function CalculatorApp({ theme }: AppWindowProps) {
  const [display, setDisplay] = useState<string>("0");
  const [stored, setStored] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [overwrite, setOverwrite] = useState<boolean>(false);
  const [history, setHistory] = useState<string[]>([]);

  const inputDigit = (d: string) => {
    if (overwrite) {
      setDisplay(d === "." ? "0." : d);
      setOverwrite(false);
      return;
    }
    if (d === "." && display.includes(".")) return;
    if (display === "0" && d !== ".") {
      setDisplay(d);
    } else {
      setDisplay(display + d);
    }
  };

  const compute = (a: number, b: number, operator: string): number => {
    switch (operator) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "×":
        return a * b;
      case "÷":
        return b === 0 ? NaN : a / b;
      default:
        return b;
    }
  };

  const formatResult = (n: number): string => {
    if (Number.isNaN(n) || !Number.isFinite(n)) return "Hata";
    const rounded = Math.round(n * 1e10) / 1e10;
    return String(rounded);
  };

  const chooseOp = (nextOp: string) => {
    const currentVal = parseFloat(display);
    if (Number.isNaN(currentVal)) return;
    if (stored !== null && op && !overwrite) {
      const res = compute(stored, currentVal, op);
      const resStr = formatResult(res);
      setHistory((prev) =>
        [`${stored} ${op} ${currentVal} = ${resStr}`, ...prev].slice(0, 6)
      );
      setDisplay(resStr);
      setStored(resStr === "Hata" ? null : Number(resStr));
    } else {
      setStored(currentVal);
    }
    setOp(nextOp);
    setOverwrite(true);
  };

  const equals = () => {
    if (stored === null || !op) return;
    const currentVal = parseFloat(display);
    if (Number.isNaN(currentVal)) return;
    const res = compute(stored, currentVal, op);
    const resStr = formatResult(res);
    setHistory((prev) =>
      [`${stored} ${op} ${currentVal} = ${resStr}`, ...prev].slice(0, 6)
    );
    setDisplay(resStr);
    setStored(null);
    setOp(null);
    setOverwrite(true);
  };

  const unaryOp = (fn: (x: number) => number, label: string) => {
    const val = parseFloat(display);
    if (Number.isNaN(val)) return;
    const resStr = formatResult(fn(val));
    setHistory((prev) => [`${label}(${val}) = ${resStr}`, ...prev].slice(0, 6));
    setDisplay(resStr);
    setOverwrite(true);
  };

  const clearAll = () => {
    setDisplay("0");
    setStored(null);
    setOp(null);
    setOverwrite(false);
  };

  const backspace = () => {
    if (overwrite || display === "Hata") {
      setDisplay("0");
      setOverwrite(false);
      return;
    }
    setDisplay(display.length > 1 ? display.slice(0, -1) : "0");
  };

  const isDark = theme === "dark";

  const btnBase = `h-11 rounded-xl font-semibold text-sm transition active:scale-95 cursor-pointer flex items-center justify-center`;
  const btnNum = isDark
    ? "bg-slate-800 hover:bg-slate-700 text-white"
    : "bg-white hover:bg-slate-100 text-slate-900 border border-slate-200";
  const btnFn = isDark
    ? "bg-slate-800/60 hover:bg-slate-700/80 text-sky-300"
    : "bg-slate-200/80 hover:bg-slate-300 text-slate-800";
  const btnOp = "bg-indigo-600 hover:bg-indigo-500 text-white";

  return (
    <div
      className={`flex flex-col h-full p-3 gap-2.5 ${
        isDark ? "bg-slate-900 text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Display */}
      <div
        className={`rounded-2xl p-3 border text-right ${
          isDark
            ? "bg-slate-950 border-slate-800"
            : "bg-white border-slate-200"
        }`}
      >
        <div className="h-4 text-[11px] opacity-55 font-mono truncate">
          {stored !== null && op ? `${stored} ${op}` : history[0] ?? ""}
        </div>
        <div className="text-3xl font-bold font-mono tracking-tight truncate mt-1">
          {display}
        </div>
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-4 gap-2 flex-1">
        <button type="button" onClick={() => unaryOp((x) => x / 100, "%")} className={`${btnBase} ${btnFn}`}>%</button>
        <button type="button" onClick={() => unaryOp((x) => Math.sqrt(x), "√")} className={`${btnBase} ${btnFn}`}>√x</button>
        <button type="button" onClick={() => unaryOp((x) => x * x, "sqr")} className={`${btnBase} ${btnFn}`}>x²</button>
        <button type="button" onClick={() => unaryOp((x) => 1 / x, "1/")} className={`${btnBase} ${btnFn}`}>1/x</button>

        <button type="button" onClick={clearAll} className={`${btnBase} bg-rose-500/20 hover:bg-rose-500/30 text-rose-400`}>C</button>
        <button type="button" onClick={() => unaryOp((x) => -x, "-")} className={`${btnBase} ${btnFn}`}>±</button>
        <button type="button" onClick={backspace} className={`${btnBase} ${btnFn}`}><Delete size={16} /></button>
        <button type="button" onClick={() => chooseOp("÷")} className={`${btnBase} ${btnOp}`}>÷</button>

        {["7", "8", "9"].map((d) => (
          <button key={d} type="button" onClick={() => inputDigit(d)} className={`${btnBase} ${btnNum}`}>{d}</button>
        ))}
        <button type="button" onClick={() => chooseOp("×")} className={`${btnBase} ${btnOp}`}>×</button>

        {["4", "5", "6"].map((d) => (
          <button key={d} type="button" onClick={() => inputDigit(d)} className={`${btnBase} ${btnNum}`}>{d}</button>
        ))}
        <button type="button" onClick={() => chooseOp("-")} className={`${btnBase} ${btnOp}`}>−</button>

        {["1", "2", "3"].map((d) => (
          <button key={d} type="button" onClick={() => inputDigit(d)} className={`${btnBase} ${btnNum}`}>{d}</button>
        ))}
        <button type="button" onClick={() => chooseOp("+")} className={`${btnBase} ${btnOp}`}>+</button>

        <button type="button" onClick={() => inputDigit("0")} className={`${btnBase} ${btnNum} col-span-2`}>0</button>
        <button type="button" onClick={() => inputDigit(".")} className={`${btnBase} ${btnNum}`}>.</button>
        <button type="button" onClick={equals} className={`${btnBase} bg-emerald-600 hover:bg-emerald-500 text-white`}>=</button>
      </div>
    </div>
  );
}
