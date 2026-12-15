"use client";

import React, { useEffect, useState } from "react";
import { Bomb, Flag, RotateCcw, Timer, Trophy } from "lucide-react";
import { AppWindowProps } from "@/lib/os-types";

type Difficulty = "easy" | "medium" | "hard";
type GameState = "idle" | "playing" | "won" | "lost";

interface LevelConfig {
  label: string;
  rows: number;
  cols: number;
  mines: number;
}

const LEVELS: Record<Difficulty, LevelConfig> = {
  easy: { label: "Başlangıç (9×9)", rows: 9, cols: 9, mines: 10 },
  medium: { label: "Orta (14×14)", rows: 14, cols: 14, mines: 30 },
  hard: { label: "Zor (16×22)", rows: 16, cols: 22, mines: 60 },
};

interface Cell {
  row: number;
  col: number;
  isMine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
  exploded?: boolean;
}

function createEmptyBoard(rows: number, cols: number): Cell[][] {
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => ({
      row,
      col,
      isMine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    }))
  );
}

function cloneBoard(board: Cell[][]): Cell[][] {
  return board.map((r) => r.map((c) => ({ ...c })));
}

function getNeighbors(
  board: Cell[][],
  row: number,
  col: number
): Cell[] {
  const rows = board.length;
  const cols = board[0].length;
  const list: Cell[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        list.push(board[nr][nc]);
      }
    }
  }
  return list;
}

function placeMines(
  board: Cell[][],
  mineCount: number,
  safeRow: number,
  safeCol: number
): Cell[][] {
  const next = cloneBoard(board);
  const rows = next.length;
  const cols = next[0].length;
  const candidates: { r: number; c: number }[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isSafeZone =
        Math.abs(r - safeRow) <= 1 && Math.abs(c - safeCol) <= 1;
      if (!isSafeZone) candidates.push({ r, c });
    }
  }

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  for (let i = 0; i < Math.min(mineCount, candidates.length); i++) {
    const { r, c } = candidates[i];
    next[r][c].isMine = true;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (next[r][c].isMine) continue;
      next[r][c].adjacent = getNeighbors(next, r, c).filter(
        (n) => n.isMine
      ).length;
    }
  }
  return next;
}

function floodReveal(board: Cell[][], startRow: number, startCol: number) {
  const queue: [number, number][] = [[startRow, startCol]];
  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    const cell = board[r][c];
    if (cell.revealed || cell.flagged) continue;
    cell.revealed = true;
    if (cell.adjacent === 0 && !cell.isMine) {
      for (const n of getNeighbors(board, r, c)) {
        if (!n.revealed && !n.flagged && !n.isMine) {
          queue.push([n.row, n.col]);
        }
      }
    }
  }
}

function checkWin(board: Cell[][]): boolean {
  for (const row of board) {
    for (const cell of row) {
      if (!cell.isMine && !cell.revealed) return false;
    }
  }
  return true;
}

const NUMBER_COLORS: Record<number, string> = {
  1: "text-sky-400",
  2: "text-emerald-400",
  3: "text-rose-400",
  4: "text-indigo-400",
  5: "text-amber-500",
  6: "text-teal-400",
  7: "text-purple-400",
  8: "text-slate-400",
};

export function MinesweeperApp({ desktopCode, theme }: AppWindowProps) {
  const isDark = theme === "dark";
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const config = LEVELS[difficulty];

  const [board, setBoard] = useState<Cell[][]>(() =>
    createEmptyBoard(LEVELS.easy.rows, LEVELS.easy.cols)
  );
  const [gameState, setGameState] = useState<GameState>("idle");
  const [elapsed, setElapsed] = useState<number>(0);
  const [flagMode, setFlagMode] = useState<boolean>(false);

  const [bestTime, setBestTime] = useState<number | null>(() => {
    if (typeof window === "undefined") return null;
    const raw = localStorage.getItem(`bulutos_ms_best_${desktopCode}_easy`);
    return raw ? Number(raw) : null;
  });

  useEffect(() => {
    if (gameState !== "playing") return;
    const timer = setInterval(() => {
      setElapsed((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [gameState]);

  const startNewGame = (nextDiff: Difficulty = difficulty) => {
    const cfg = LEVELS[nextDiff];
    setDifficulty(nextDiff);
    setBoard(createEmptyBoard(cfg.rows, cfg.cols));
    setGameState("idle");
    setElapsed(0);
    if (typeof window !== "undefined") {
      const raw = localStorage.getItem(
        `bulutos_ms_best_${desktopCode}_${nextDiff}`
      );
      setBestTime(raw ? Number(raw) : null);
    }
  };

  const flagCount = board
    .flat()
    .filter((c) => c.flagged).length;
  const remainingMines = config.mines - flagCount;

  const toggleFlag = (row: number, col: number) => {
    if (gameState === "won" || gameState === "lost") return;
    const cell = board[row][col];
    if (cell.revealed) return;
    const next = cloneBoard(board);
    next[row][col].flagged = !next[row][col].flagged;
    setBoard(next);
  };

  const handleLoss = (next: Cell[][], hitRow: number, hitCol: number) => {
    next[hitRow][hitCol].exploded = true;
    for (const r of next) {
      for (const c of r) {
        if (c.isMine) c.revealed = true;
      }
    }
    setBoard(next);
    setGameState("lost");
  };

  const handleWin = (next: Cell[][]) => {
    for (const r of next) {
      for (const c of r) {
        if (c.isMine) c.flagged = true;
      }
    }
    setBoard(next);
    setGameState("won");
    setBestTime((prev) => {
      const candidate = prev === null ? elapsed : Math.min(prev, elapsed);
      if (typeof window !== "undefined") {
        localStorage.setItem(
          `bulutos_ms_best_${desktopCode}_${difficulty}`,
          String(candidate)
        );
      }
      return candidate;
    });
  };

  const handleCellLeftClick = (row: number, col: number) => {
    if (gameState === "won" || gameState === "lost") return;
    if (flagMode) {
      toggleFlag(row, col);
      return;
    }

    let working = board;
    if (gameState === "idle") {
      working = placeMines(board, config.mines, row, col);
      setGameState("playing");
    } else {
      working = cloneBoard(board);
    }

    const target = working[row][col];
    if (target.flagged) return;

    // Chord reveal if clicking an already revealed numbered cell
    if (target.revealed) {
      if (target.adjacent === 0) return;
      const neighbors = getNeighbors(working, row, col);
      const adjFlags = neighbors.filter((n) => n.flagged).length;
      if (adjFlags !== target.adjacent) return;

      for (const n of neighbors) {
        if (!n.revealed && !n.flagged) {
          if (n.isMine) {
            handleLoss(working, n.row, n.col);
            return;
          }
          floodReveal(working, n.row, n.col);
        }
      }
      if (checkWin(working)) {
        handleWin(working);
      } else {
        setBoard(working);
      }
      return;
    }

    if (target.isMine) {
      handleLoss(working, row, col);
      return;
    }

    floodReveal(working, row, col);
    if (checkWin(working)) {
      handleWin(working);
    } else {
      setBoard(working);
    }
  };

  const cellSize =
    difficulty === "hard"
      ? "w-6 h-6 text-[11px]"
      : difficulty === "medium"
      ? "w-7 h-7 text-xs"
      : "w-9 h-9 text-sm";

  return (
    <div
      className={`flex flex-col h-full text-xs select-none ${
        isDark ? "bg-slate-900 text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Top Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b ${
          isDark
            ? "border-slate-800 bg-slate-900"
            : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex items-center gap-2">
          <select
            value={difficulty}
            onChange={(e) => startNewGame(e.target.value as Difficulty)}
            className={`px-2 py-1 rounded-lg border outline-none ${
              isDark
                ? "bg-slate-950 border-slate-700"
                : "bg-white border-slate-300"
            }`}
          >
            {(Object.keys(LEVELS) as Difficulty[]).map((k) => (
              <option key={k} value={k}>
                {LEVELS[k].label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setFlagMode((f) => !f)}
            title="Tek tıkla bayrak koy/kaldır"
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-medium transition cursor-pointer ${
              flagMode
                ? "bg-amber-600 text-white border-amber-500"
                : isDark
                ? "border-slate-700 hover:bg-slate-800"
                : "border-slate-300 hover:bg-slate-100"
            }`}
          >
            <Flag size={13} />
            {flagMode ? "Bayrak Modu: Açık" : "Bayrak Modu"}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 font-mono font-bold">
            <Bomb size={13} />
            <span>{remainingMines}</span>
          </div>

          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-400 font-mono font-bold">
            <Timer size={13} />
            <span>{String(elapsed).padStart(3, "0")}s</span>
          </div>

          {bestTime !== null && (
            <div
              title="En iyi süre"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 text-amber-400 font-mono"
            >
              <Trophy size={12} />
              <span>{bestTime}s</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => startNewGame(difficulty)}
            title="Yeni Oyun"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer"
          >
            <RotateCcw size={13} />
            Yeni
          </button>
        </div>
      </div>

      {/* Status Banner */}
      {(gameState === "won" || gameState === "lost") && (
        <div
          className={`px-3 py-1.5 text-center font-semibold border-b ${
            gameState === "won"
              ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
              : "bg-rose-500/20 text-rose-400 border-rose-500/30"
          }`}
        >
          {gameState === "won"
            ? `Tebrikler! Tüm mayınları ${elapsed} saniyede temizlediniz.`
            : "Mayına bastınız! Tekrar denemek için 'Yeni' düğmesine tıklayın."}
        </div>
      )}

      {/* Board */}
      <div className="flex-1 overflow-auto os-scroll flex items-center justify-center p-3">
        <div
          onContextMenu={(e) => e.preventDefault()}
          className={`inline-grid gap-1 p-2.5 rounded-2xl border shadow-xl ${
            isDark
              ? "bg-slate-950 border-slate-800"
              : "bg-slate-200 border-slate-300"
          }`}
          style={{
            gridTemplateColumns: `repeat(${config.cols}, minmax(0, 1fr))`,
          }}
        >
          {board.map((row) =>
            row.map((cell) => {
              let content: React.ReactNode = null;
              let cellClasses = "";

              if (cell.revealed) {
                if (cell.isMine) {
                  content = <Bomb size={difficulty === "hard" ? 13 : 15} />;
                  cellClasses = cell.exploded
                    ? "bg-rose-600 text-white border-rose-400"
                    : isDark
                    ? "bg-slate-800 text-rose-400 border-slate-700"
                    : "bg-slate-300 text-rose-600 border-slate-400";
                } else {
                  content =
                    cell.adjacent > 0 ? (
                      <span
                        className={`font-bold ${
                          NUMBER_COLORS[cell.adjacent] ?? ""
                        }`}
                      >
                        {cell.adjacent}
                      </span>
                    ) : null;
                  cellClasses = isDark
                    ? "bg-slate-900 border-slate-800/80"
                    : "bg-white border-slate-200";
                }
              } else if (cell.flagged) {
                content = (
                  <Flag
                    size={difficulty === "hard" ? 12 : 14}
                    className="text-amber-400 fill-amber-400/40"
                  />
                );
                cellClasses = isDark
                  ? "bg-slate-800 hover:bg-slate-700 border-slate-600"
                  : "bg-slate-100 hover:bg-slate-50 border-slate-300";
              } else {
                cellClasses = isDark
                  ? "bg-slate-800 hover:bg-slate-700 border-slate-600/80 shadow-inner"
                  : "bg-slate-100 hover:bg-white border-slate-300 shadow-xs";
              }

              return (
                <button
                  key={`${cell.row}-${cell.col}`}
                  type="button"
                  onClick={() => handleCellLeftClick(cell.row, cell.col)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleFlag(cell.row, cell.col);
                  }}
                  className={`${cellSize} rounded-md border flex items-center justify-center transition cursor-pointer ${cellClasses}`}
                >
                  {content}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Footer Hint */}
      <div
        className={`px-3 py-1.5 border-t text-[11px] opacity-70 flex justify-between ${
          isDark ? "border-slate-800" : "border-slate-200"
        }`}
      >
        <span>Sol tık: Aç • Sağ tık: Bayrak • Sayıya tıkla: Hızlı aç</span>
        <span>{config.mines} Mayın</span>
      </div>
    </div>
  );
}
