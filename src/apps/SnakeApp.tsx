"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  Play,
  RotateCcw,
  Trophy,
} from "lucide-react";
import { AppWindowProps } from "@/lib/os-types";

interface Point {
  x: number;
  y: number;
}

type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";
type SpeedPreset = "slow" | "normal" | "fast";
type GameStatus = "idle" | "playing" | "paused" | "gameover";

const GRID_SIZE = 20;
const CANVAS_PX = 400;
const CELL_PX = CANVAS_PX / GRID_SIZE;

const SPEED_MS: Record<SpeedPreset, number> = {
  slow: 150,
  normal: 105,
  fast: 70,
};

const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 9, y: 10 },
  { x: 8, y: 10 },
];

function randomFood(occupied: Point[]): Point {
  const free: Point[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!occupied.some((p) => p.x === x && p.y === y)) {
        free.push({ x, y });
      }
    }
  }
  if (free.length === 0) return { x: 0, y: 0 };
  return free[Math.floor(Math.random() * free.length)];
}

function isOpposite(a: Direction, b: Direction): boolean {
  return (
    (a === "UP" && b === "DOWN") ||
    (a === "DOWN" && b === "UP") ||
    (a === "LEFT" && b === "RIGHT") ||
    (a === "RIGHT" && b === "LEFT")
  );
}

export function SnakeApp({ desktopCode, theme }: AppWindowProps) {
  const storageKey = `bulutos_snake_best_${desktopCode}`;
  const isDark = theme === "dark";

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const snakeRef = useRef<Point[]>([...INITIAL_SNAKE]);
  const dirRef = useRef<Direction>("RIGHT");
  const dirQueueRef = useRef<Direction[]>([]);
  const foodRef = useRef<Point>({ x: 15, y: 10 });

  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    const saved = Number(localStorage.getItem(storageKey) ?? "0");
    return Number.isFinite(saved) ? saved : 0;
  });
  const [status, setStatus] = useState<GameStatus>("idle");
  const [speed, setSpeed] = useState<SpeedPreset>("normal");

  const drawBoard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = isDark ? "#020617" : "#f8fafc";
    ctx.fillRect(0, 0, CANVAS_PX, CANVAS_PX);

    // Subtle grid
    ctx.strokeStyle = isDark
      ? "rgba(148, 163, 184, 0.08)"
      : "rgba(15, 23, 42, 0.06)";
    ctx.lineWidth = 1;
    for (let i = 1; i < GRID_SIZE; i++) {
      const pos = i * CELL_PX;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, CANVAS_PX);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(CANVAS_PX, pos);
      ctx.stroke();
    }

    // Food (glowing apple)
    const food = foodRef.current;
    const fx = food.x * CELL_PX + CELL_PX / 2;
    const fy = food.y * CELL_PX + CELL_PX / 2;
    ctx.save();
    ctx.fillStyle = "#f43f5e";
    ctx.shadowColor = "rgba(244, 63, 94, 0.65)";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(fx, fy, CELL_PX * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Snake segments
    const snake = snakeRef.current;
    snake.forEach((seg, idx) => {
      const x = seg.x * CELL_PX + 2;
      const y = seg.y * CELL_PX + 2;
      const size = CELL_PX - 4;
      const isHead = idx === 0;

      ctx.fillStyle = isHead
        ? "#34d399"
        : idx % 2 === 0
        ? "#10b981"
        : "#059669";

      ctx.beginPath();
      ctx.roundRect(x, y, size, size, isHead ? 6 : 4);
      ctx.fill();

      if (isHead) {
        ctx.fillStyle = "#022c22";
        const dir = dirRef.current;
        const eye1 =
          dir === "RIGHT"
            ? [x + size - 5, y + 4]
            : dir === "LEFT"
            ? [x + 3, y + 4]
            : dir === "UP"
            ? [x + 4, y + 3]
            : [x + 4, y + size - 5];
        const eye2 =
          dir === "RIGHT"
            ? [x + size - 5, y + size - 6]
            : dir === "LEFT"
            ? [x + 3, y + size - 6]
            : dir === "UP"
            ? [x + size - 6, y + 3]
            : [x + size - 6, y + size - 5];

        ctx.fillRect(eye1[0], eye1[1], 2.5, 2.5);
        ctx.fillRect(eye2[0], eye2[1], 2.5, 2.5);
      }
    });
  }, [isDark]);

  useEffect(() => {
    drawBoard();
  }, [drawBoard]);

  useEffect(() => {
    containerRef.current?.focus();
  }, []);

  const resetAndStart = useCallback(() => {
    const startSnake = [...INITIAL_SNAKE];
    snakeRef.current = startSnake;
    dirRef.current = "RIGHT";
    dirQueueRef.current = [];
    foodRef.current = randomFood(startSnake);
    setScore(0);
    setStatus("playing");
    drawBoard();
    containerRef.current?.focus();
  }, [drawBoard]);

  const queueDirection = useCallback(
    (next: Direction) => {
      if (status === "idle") {
        resetAndStart();
      }
      const lastPlanned =
        dirQueueRef.current.length > 0
          ? dirQueueRef.current[dirQueueRef.current.length - 1]
          : dirRef.current;
      if (next !== lastPlanned && !isOpposite(next, lastPlanned)) {
        if (dirQueueRef.current.length < 2) {
          dirQueueRef.current.push(next);
        }
      }
    },
    [status, resetAndStart]
  );

  useEffect(() => {
    if (status !== "playing") return;

    const timer = setInterval(() => {
      if (dirQueueRef.current.length > 0) {
        dirRef.current = dirQueueRef.current.shift()!;
      }

      const currentSnake = snakeRef.current;
      const head = currentSnake[0];
      const d = dirRef.current;

      const nextHead: Point = {
        x: head.x + (d === "RIGHT" ? 1 : d === "LEFT" ? -1 : 0),
        y: head.y + (d === "DOWN" ? 1 : d === "UP" ? -1 : 0),
      };

      const eating =
        nextHead.x === foodRef.current.x && nextHead.y === foodRef.current.y;
      const bodyToCheck = eating
        ? currentSnake
        : currentSnake.slice(0, currentSnake.length - 1);

      const hitWall =
        nextHead.x < 0 ||
        nextHead.x >= GRID_SIZE ||
        nextHead.y < 0 ||
        nextHead.y >= GRID_SIZE;
      const hitSelf = bodyToCheck.some(
        (p) => p.x === nextHead.x && p.y === nextHead.y
      );

      if (hitWall || hitSelf) {
        setStatus("gameover");
        return;
      }

      const nextSnake = eating
        ? [nextHead, ...currentSnake]
        : [nextHead, ...currentSnake.slice(0, -1)];

      snakeRef.current = nextSnake;

      if (eating) {
        foodRef.current = randomFood(nextSnake);
        setScore((prev) => {
          const updated = prev + 10;
          setBestScore((prevBest) => {
            const nextBest = Math.max(prevBest, updated);
            if (nextBest > prevBest && typeof window !== "undefined") {
              localStorage.setItem(storageKey, String(nextBest));
            }
            return nextBest;
          });
          return updated;
        });
      }

      drawBoard();
    }, SPEED_MS[speed]);

    return () => clearInterval(timer);
  }, [status, speed, drawBoard, storageKey]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const key = e.key;
    if (
      key === "ArrowUp" ||
      key === "ArrowDown" ||
      key === "ArrowLeft" ||
      key === "ArrowRight" ||
      key === " "
    ) {
      e.preventDefault();
    }

    if (key === "ArrowUp" || key === "w" || key === "W") {
      queueDirection("UP");
    } else if (key === "ArrowDown" || key === "s" || key === "S") {
      queueDirection("DOWN");
    } else if (key === "ArrowLeft" || key === "a" || key === "A") {
      queueDirection("LEFT");
    } else if (key === "ArrowRight" || key === "d" || key === "D") {
      queueDirection("RIGHT");
    } else if (key === " ") {
      if (status === "playing") setStatus("paused");
      else if (status === "paused") setStatus("playing");
      else resetAndStart();
    } else if (key === "r" || key === "R") {
      resetAndStart();
    }
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onClick={() => containerRef.current?.focus()}
      className={`flex flex-col h-full outline-none text-xs select-none ${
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
        <div className="flex items-center gap-3">
          <div className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-bold font-mono">
            Skor: {score}
          </div>
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400 font-semibold font-mono">
            <Trophy size={13} />
            Rekor: {bestScore}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={speed}
            onChange={(e) => setSpeed(e.target.value as SpeedPreset)}
            className={`px-2 py-1 rounded-lg border text-xs outline-none ${
              isDark
                ? "bg-slate-950 border-slate-700"
                : "bg-white border-slate-300"
            }`}
          >
            <option value="slow">Yavaş</option>
            <option value="normal">Normal</option>
            <option value="fast">Hızlı</option>
          </select>

          {status === "playing" ? (
            <button
              type="button"
              onClick={() => setStatus("paused")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-medium cursor-pointer"
            >
              <Pause size={13} />
              Duraklat
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                status === "paused" ? setStatus("playing") : resetAndStart()
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium cursor-pointer"
            >
              <Play size={13} />
              {status === "paused" ? "Devam Et" : "Başla"}
            </button>
          )}

          <button
            type="button"
            onClick={resetAndStart}
            title="Yeniden Başlat (R)"
            className={`p-1.5 rounded-lg border cursor-pointer ${
              isDark
                ? "border-slate-700 hover:bg-slate-800"
                : "border-slate-300 hover:bg-slate-200"
            }`}
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* Board */}
      <div className="flex-1 flex flex-col items-center justify-center p-3 gap-2 min-h-0">
        <div className="relative rounded-2xl overflow-hidden border border-slate-500/25 shadow-xl">
          <canvas
            ref={canvasRef}
            width={CANVAS_PX}
            height={CANVAS_PX}
            className="block w-[320px] h-[320px] sm:w-[360px] sm:h-[360px]"
          />

          {status !== "playing" && (
            <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex flex-col items-center justify-center text-white p-4 text-center gap-3">
              {status === "idle" && (
                <>
                  <div className="text-lg font-bold">Yılan Oyunu</div>
                  <p className="text-xs text-slate-300 max-w-xs">
                    Ok tuşları veya WASD ile yönlendirin. Boşluk tuşu oyunu
                    duraklatır.
                  </p>
                </>
              )}
              {status === "paused" && (
                <div className="text-lg font-bold text-amber-300">
                  Oyun Duraklatıldı
                </div>
              )}
              {status === "gameover" && (
                <>
                  <div className="text-lg font-bold text-rose-400">
                    Oyun Bitti!
                  </div>
                  <div className="text-sm font-mono">Skorunuz: {score}</div>
                </>
              )}
              <button
                type="button"
                onClick={() =>
                  status === "paused" ? setStatus("playing") : resetAndStart()
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold text-xs shadow-lg cursor-pointer"
              >
                <Play size={14} />
                {status === "paused"
                  ? "Devam Et"
                  : status === "gameover"
                  ? "Tekrar Oyna"
                  : "Oyunu Başlat"}
              </button>
            </div>
          )}
        </div>

        {/* Touch / Mouse D-Pad */}
        <div className="flex items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => queueDirection("LEFT")}
            className={`p-2 rounded-lg border cursor-pointer ${
              isDark
                ? "bg-slate-800 border-slate-700 hover:bg-slate-700"
                : "bg-white border-slate-300 hover:bg-slate-100"
            }`}
          >
            <ArrowLeft size={14} />
          </button>
          <button
            type="button"
            onClick={() => queueDirection("UP")}
            className={`p-2 rounded-lg border cursor-pointer ${
              isDark
                ? "bg-slate-800 border-slate-700 hover:bg-slate-700"
                : "bg-white border-slate-300 hover:bg-slate-100"
            }`}
          >
            <ArrowUp size={14} />
          </button>
          <button
            type="button"
            onClick={() => queueDirection("DOWN")}
            className={`p-2 rounded-lg border cursor-pointer ${
              isDark
                ? "bg-slate-800 border-slate-700 hover:bg-slate-700"
                : "bg-white border-slate-300 hover:bg-slate-100"
            }`}
          >
            <ArrowDown size={14} />
          </button>
          <button
            type="button"
            onClick={() => queueDirection("RIGHT")}
            className={`p-2 rounded-lg border cursor-pointer ${
              isDark
                ? "bg-slate-800 border-slate-700 hover:bg-slate-700"
                : "bg-white border-slate-300 hover:bg-slate-100"
            }`}
          >
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
