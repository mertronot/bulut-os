"use client";

import React, { useRef } from "react";
import { Maximize2, Minimize2, Minus, X } from "lucide-react";
import { AppDefinition, ThemeMode, WindowState } from "@/lib/os-types";
import { AppIcon } from "./AppIcon";
import { TOP_BAR_HEIGHT } from "./TopMenuBar";

export const TASKBAR_HEIGHT = 64; // Floating bottom dock clearance

interface WindowFrameProps {
  win: WindowState;
  app: AppDefinition;
  isFocused: boolean;
  theme: ThemeMode;
  onFocus: (id: string) => void;
  onClose: (id: string) => void;
  onMinimize: (id: string) => void;
  onToggleMaximize: (id: string) => void;
  onUpdateRect: (
    id: string,
    rect: { x: number; y: number; w: number; h: number }
  ) => void;
  children: React.ReactNode;
}

type ResizeDir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export function WindowFrame({
  win,
  app,
  isFocused,
  theme,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onUpdateRect,
  children,
}: WindowFrameProps) {
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const resizeStateRef = useRef<{
    dir: ResizeDir;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const handleTitlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    onFocus(win.id);
    if (win.maximized) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
    };
  };

  const handleTitlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight - TASKBAR_HEIGHT;
    const nextX = Math.max(
      -win.w + 100,
      Math.min(vw - 100, drag.origX + (e.clientX - drag.startX))
    );
    const nextY = Math.max(
      TOP_BAR_HEIGHT,
      Math.min(vh - 38, drag.origY + (e.clientY - drag.startY))
    );
    onUpdateRect(win.id, { x: nextX, y: nextY, w: win.w, h: win.h });
  };

  const handleTitlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current) {
      dragStateRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const dir = e.currentTarget.dataset.dir as ResizeDir | undefined;
    if (!dir || e.button !== 0 || win.maximized) return;
    e.stopPropagation();
    onFocus(win.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeStateRef.current = {
      dir,
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      origW: win.w,
      origH: win.h,
    };
  };

  const moveResize = (e: React.PointerEvent<HTMLDivElement>) => {
    const rs = resizeStateRef.current;
    if (!rs) return;
    const dx = e.clientX - rs.startX;
    const dy = e.clientY - rs.startY;
    const minW = app.minSize.w;
    const minH = app.minSize.h;
    const maxH = window.innerHeight - TASKBAR_HEIGHT;
    const maxW = window.innerWidth;

    let x = rs.origX;
    let y = rs.origY;
    let w = rs.origW;
    let h = rs.origH;

    if (rs.dir.includes("e")) {
      w = Math.max(minW, Math.min(maxW - x, rs.origW + dx));
    }
    if (rs.dir.includes("s")) {
      h = Math.max(minH, Math.min(maxH - y, rs.origH + dy));
    }
    if (rs.dir.includes("w")) {
      const nextW = Math.max(minW, rs.origW - dx);
      const nextX = rs.origX + (rs.origW - nextW);
      if (nextX >= 0) {
        x = nextX;
        w = nextW;
      } else {
        x = 0;
        w = rs.origX + rs.origW;
      }
    }
    if (rs.dir.includes("n")) {
      const nextH = Math.max(minH, rs.origH - dy);
      const nextY = rs.origY + (rs.origH - nextH);
      if (nextY >= TOP_BAR_HEIGHT) {
        y = nextY;
        h = nextH;
      } else {
        y = TOP_BAR_HEIGHT;
        h = rs.origY + rs.origH - TOP_BAR_HEIGHT;
      }
    }

    onUpdateRect(win.id, { x, y, w, h });
  };

  const endResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (resizeStateRef.current) {
      resizeStateRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const isDark = theme === "dark";

  const frameStyle: React.CSSProperties = win.maximized
    ? {
        left: 0,
        top: TOP_BAR_HEIGHT,
        width: "100%",
        height: `calc(100% - ${TOP_BAR_HEIGHT + TASKBAR_HEIGHT}px)`,
        zIndex: win.z,
      }
    : {
        left: win.x,
        top: win.y,
        width: win.w,
        height: win.h,
        zIndex: win.z,
      };

  const resizeHandles: { dir: ResizeDir; className: string }[] = [
    { dir: "n", className: "top-0 left-2 right-2 h-1.5 cursor-ns-resize" },
    { dir: "s", className: "bottom-0 left-2 right-2 h-1.5 cursor-ns-resize" },
    { dir: "e", className: "top-2 bottom-2 right-0 w-1.5 cursor-ew-resize" },
    { dir: "w", className: "top-2 bottom-2 left-0 w-1.5 cursor-ew-resize" },
    { dir: "nw", className: "top-0 left-0 w-3 h-3 cursor-nwse-resize" },
    { dir: "ne", className: "top-0 right-0 w-3 h-3 cursor-nesw-resize" },
    { dir: "sw", className: "bottom-0 left-0 w-3 h-3 cursor-nesw-resize" },
    { dir: "se", className: "bottom-0 right-0 w-3 h-3 cursor-nwse-resize" },
  ];

  return (
    <div
      style={frameStyle}
      onPointerDown={() => onFocus(win.id)}
      className={`fixed flex flex-col overflow-hidden animate-os-window backdrop-blur-2xl ${
        win.minimized ? "hidden" : ""
      } ${win.maximized ? "rounded-none" : "rounded-[18px]"} border transition-shadow ${
        isFocused
          ? isDark
            ? "border-white/25 shadow-[0_28px_70px_-14px_rgba(0,0,0,0.72)]"
            : "border-white/80 shadow-[0_28px_70px_-14px_rgba(15,23,42,0.28)]"
          : isDark
          ? "border-white/12 shadow-xl opacity-95"
          : "border-white/55 shadow-xl opacity-95"
      } ${isDark ? "bg-slate-900/86" : "bg-white/88"}`}
    >
      {/* macOS 27 Liquid Glass Title Bar with Left Traffic Lights */}
      <div
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handleTitlePointerUp}
        onDoubleClick={() => onToggleMaximize(win.id)}
        className={`h-9 shrink-0 flex items-center justify-between px-3.5 border-b select-none backdrop-blur-xl ${
          win.maximized ? "cursor-default" : "cursor-grab active:cursor-grabbing"
        } ${
          isDark
            ? isFocused
              ? "bg-slate-900/75 border-white/12 text-slate-100"
              : "bg-slate-900/55 border-white/8 text-slate-400"
            : isFocused
            ? "bg-white/75 border-black/8 text-slate-900"
            : "bg-white/55 border-black/6 text-slate-500"
        }`}
      >
        {/* Left: macOS Traffic Lights */}
        <div
          className="group/lights flex items-center gap-2 shrink-0"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onClose(win.id)}
            title="Kapat"
            className="w-3.5 h-3.5 rounded-full bg-[#FF5F57] border border-black/15 flex items-center justify-center text-[#5c0805] cursor-pointer transition hover:brightness-95"
          >
            <X size={9} className="opacity-0 group-hover/lights:opacity-100 transition-opacity" strokeWidth={2.8} />
          </button>
          <button
            type="button"
            onClick={() => onMinimize(win.id)}
            title="Küçült"
            className="w-3.5 h-3.5 rounded-full bg-[#FEBC2E] border border-black/15 flex items-center justify-center text-[#6e4900] cursor-pointer transition hover:brightness-95"
          >
            <Minus size={9} className="opacity-0 group-hover/lights:opacity-100 transition-opacity" strokeWidth={2.8} />
          </button>
          <button
            type="button"
            onClick={() => onToggleMaximize(win.id)}
            title={win.maximized ? "Geri Yükle" : "Tam Boyut"}
            className="w-3.5 h-3.5 rounded-full bg-[#28C840] border border-black/15 flex items-center justify-center text-[#074d12] cursor-pointer transition hover:brightness-95"
          >
            {win.maximized ? (
              <Minimize2 size={8} className="opacity-0 group-hover/lights:opacity-100 transition-opacity" strokeWidth={2.8} />
            ) : (
              <Maximize2 size={8} className="opacity-0 group-hover/lights:opacity-100 transition-opacity" strokeWidth={2.8} />
            )}
          </button>
        </div>

        {/* Center: App Icon + Title */}
        <div className="flex items-center gap-2 min-w-0 px-3">
          <AppIcon
            iconKey={app.iconKey}
            accentFrom={app.accentFrom}
            accentTo={app.accentTo}
            size="sm"
          />
          <span className="text-xs font-semibold truncate">{win.title}</span>
        </div>

        {/* Right spacer to keep title visually centered */}
        <div className="w-14 shrink-0" />
      </div>

      {/* Window Content */}
      <div className="flex-1 min-h-0 relative overflow-hidden">{children}</div>

      {/* Resize Handles */}
      {!win.maximized &&
        resizeHandles.map((h) => (
          <div
            key={h.dir}
            data-dir={h.dir}
            onPointerDown={handleResizePointerDown}
            onPointerMove={moveResize}
            onPointerUp={endResize}
            className={`absolute z-20 ${h.className}`}
          />
        ))}
    </div>
  );
}
