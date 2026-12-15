"use client";

import React, { useEffect, useRef, useState } from "react";
import { AppWindowProps, formatBytes } from "@/lib/os-types";
import {
  createFolderInFs,
  listFs,
  readTextFromFs,
} from "@/lib/fs-client";

interface TerminalLine {
  id: string;
  kind: "cmd" | "out" | "err" | "info";
  text: string;
}

function resolveTerminalPath(cwd: string, target?: string): string {
  if (!target || target === ".") return cwd;
  if (target === "/" || target === "~") return "";
  const rawParts = (
    target.startsWith("/") ? target.slice(1) : cwd ? `${cwd}/${target}` : target
  ).split("/");
  const stack: string[] = [];
  for (const part of rawParts) {
    if (!part || part === ".") continue;
    if (part === "..") stack.pop();
    else stack.push(part);
  }
  return stack.join("/");
}

export function TerminalApp({ desktopCode }: AppWindowProps) {
  const [cwd, setCwd] = useState<string>("");
  const [input, setInput] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [lines, setLines] = useState<TerminalLine[]>([
    {
      id: "init-1",
      kind: "info",
      text: `BulutOS Terminal v1.0 — Uzak masaüstü: ${desktopCode}`,
    },
    {
      id: "init-2",
      kind: "info",
      text: `Kullanılabilir komutlar için "help" yazın.`,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [lines]);

  const appendLine = (kind: TerminalLine["kind"], text: string) => {
    setLines((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, kind, text },
    ]);
  };

  const runCommand = async (rawCmd: string) => {
    const trimmed = rawCmd.trim();
    const promptPath = cwd ? `/${cwd}` : "~";
    appendLine("cmd", `${desktopCode}@bulutos:${promptPath}$ ${trimmed}`);
    if (!trimmed) return;

    setHistory((prev) => [trimmed, ...prev].slice(0, 30));
    setHistoryIdx(-1);

    const parts = trimmed.match(/(?:[^\s"]+|"[^"]*")+/g) ?? [];
    const cmd = (parts[0] ?? "").toLowerCase();
    const args = parts.slice(1).map((a) => a.replace(/^"|"$/g, ""));

    if (cmd === "clear") {
      setLines([]);
      return;
    }

    if (cmd === "help") {
      appendLine(
        "out",
        [
          "Kullanılabilir komutlar:",
          "  help              Bu yardım listesini gösterir",
          "  ls [yol]          Bulut klasöründeki dosya ve klasörleri listeler",
          "  cd <yol>          Klasör değiştirir (ör. cd Belgeler, cd .., cd /)",
          "  pwd               Geçerli klasör yolunu gösterir",
          "  cat <dosya>       Buluttaki metin dosyasının içeriğini yazdırır",
          "  mkdir <klasör>    Geçerli konumda yeni klasör oluşturur",
          "  whoami            Aktif masaüstü kodunu gösterir",
          "  date              Sistem tarih ve saatini gösterir",
          "  echo <metin>      Metni ekrana yazdırır",
          "  clear             Terminal ekranını temizler",
        ].join("\n")
      );
      return;
    }

    if (cmd === "pwd") {
      appendLine("out", `/${cwd}`);
      return;
    }

    if (cmd === "whoami") {
      appendLine("out", desktopCode);
      return;
    }

    if (cmd === "date") {
      appendLine("out", new Date().toLocaleString("tr-TR"));
      return;
    }

    if (cmd === "echo") {
      appendLine("out", args.join(" "));
      return;
    }

    setBusy(true);
    try {
      if (cmd === "ls") {
        const target = resolveTerminalPath(cwd, args[0]);
        const res = await listFs(desktopCode, target);
        if (res.entries.length === 0) {
          appendLine("info", "(boş klasör)");
        } else {
          const out = res.entries
            .map((e) =>
              e.type === "folder"
                ? `[KLASÖR]  ${e.name}/`
                : `[DOSYA]   ${e.name.padEnd(28, " ")} ${formatBytes(e.size)}`
            )
            .join("\n");
          appendLine("out", out);
        }
      } else if (cmd === "cd") {
        const nextPath = resolveTerminalPath(cwd, args[0] ?? "/");
        if (nextPath !== "") {
          const parent = nextPath.includes("/")
            ? nextPath.slice(0, nextPath.lastIndexOf("/"))
            : "";
          const folderName = nextPath.split("/").pop()!;
          const parentListing = await listFs(desktopCode, parent);
          const found = parentListing.entries.find(
            (e) => e.type === "folder" && e.name === folderName
          );
          if (!found) {
            appendLine("err", `cd: "${args[0]}" klasörü bulunamadı.`);
            return;
          }
        }
        setCwd(nextPath);
      } else if (cmd === "cat") {
        if (!args[0]) {
          appendLine("err", "Kullanım: cat <dosya_adi>");
          return;
        }
        const targetFile = resolveTerminalPath(cwd, args[0]);
        const text = await readTextFromFs(desktopCode, targetFile);
        appendLine("out", text);
      } else if (cmd === "mkdir") {
        if (!args[0]) {
          appendLine("err", "Kullanım: mkdir <klasör_adi>");
          return;
        }
        await createFolderInFs(desktopCode, cwd, args[0]);
        appendLine("info", `Klasör oluşturuldu: ${args[0]}`);
      } else {
        appendLine(
          "err",
          `Komut bulunamadı: ${cmd}. Yardım için "help" yazın.`
        );
      }
    } catch (err) {
      appendLine(
        "err",
        err instanceof Error ? err.message : "Komut çalıştırılamadı."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="flex flex-col h-full bg-slate-950 text-slate-100 font-mono text-xs p-3 cursor-text"
    >
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto os-scroll space-y-1.5 whitespace-pre-wrap break-words"
      >
        {lines.map((line) => (
          <div
            key={line.id}
            className={
              line.kind === "cmd"
                ? "text-sky-400 font-semibold"
                : line.kind === "err"
                ? "text-rose-400"
                : line.kind === "info"
                ? "text-emerald-400/90"
                : "text-slate-200"
            }
          >
            {line.text}
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) return;
          const cmd = input;
          setInput("");
          runCommand(cmd);
        }}
        className="flex items-center gap-2 pt-2 border-t border-slate-800 mt-2"
      >
        <span className="text-emerald-400 shrink-0 font-semibold">
          {desktopCode}@bulutos:{cwd ? `/${cwd}` : "~"}$
        </span>
        <input
          ref={inputRef}
          autoFocus
          value={input}
          disabled={busy}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp") {
              e.preventDefault();
              if (history.length === 0) return;
              const nextIdx = Math.min(history.length - 1, historyIdx + 1);
              setHistoryIdx(nextIdx);
              setInput(history[nextIdx]);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              if (historyIdx <= 0) {
                setHistoryIdx(-1);
                setInput("");
              } else {
                const nextIdx = historyIdx - 1;
                setHistoryIdx(nextIdx);
                setInput(history[nextIdx]);
              }
            }
          }}
          placeholder={busy ? "Çalıştırılıyor..." : "Komut yazın..."}
          className="flex-1 bg-transparent outline-none text-slate-100 placeholder:text-slate-600"
        />
      </form>
    </div>
  );
}
