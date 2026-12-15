"use client";

import React from "react";
import {
  Activity,
  Bomb,
  Braces,
  Calculator,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  KeyRound,
  Layers,
  QrCode,
  Terminal,
  File,
  FileCode,
  FileImage,
  FileType,
} from "lucide-react";

interface AppIconProps {
  iconKey: string;
  accentFrom: string;
  accentTo: string;
  size?: "sm" | "md" | "lg" | "xl";
}

export function AppIcon({
  iconKey,
  accentFrom,
  accentTo,
  size = "md",
}: AppIconProps) {
  const boxClass =
    size === "sm"
      ? "w-6 h-6 rounded-[7px]"
      : size === "lg"
      ? "w-13 h-13 rounded-[15px]"
      : size === "xl"
      ? "w-14 h-14 rounded-[17px]"
      : "w-9 h-9 rounded-[10px]";
  const iconSize =
    size === "sm" ? 13 : size === "lg" ? 26 : size === "xl" ? 28 : 18;

  const renderGlyph = () => {
    switch (iconKey) {
      case "explorer":
        return <FolderOpen size={iconSize} className="text-white drop-shadow-xs" />;
      case "taskmgr":
        return <Activity size={iconSize} className="text-white drop-shadow-xs" />;
      case "notepad":
        return <FileText size={iconSize} className="text-white drop-shadow-xs" />;
      case "photo":
        return <ImageIcon size={iconSize} className="text-white drop-shadow-xs" />;
      case "pdf":
        return <Layers size={iconSize} className="text-white drop-shadow-xs" />;
      case "calculator":
        return <Calculator size={iconSize} className="text-white drop-shadow-xs" />;
      case "qr":
        return <QrCode size={iconSize} className="text-white drop-shadow-xs" />;
      case "password":
        return <KeyRound size={iconSize} className="text-white drop-shadow-xs" />;
      case "json":
        return <Braces size={iconSize} className="text-white drop-shadow-xs" />;
      case "terminal":
        return <Terminal size={iconSize} className="text-white drop-shadow-xs" />;
      case "snake":
        return (
          <svg
            width={iconSize}
            height={iconSize}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-white drop-shadow-xs"
          >
            <path d="M5 17c0-2.5 2-4 4.5-4h4c2.5 0 4.5-1.5 4.5-4s-2-4-4.5-4H8" />
            <circle cx="7.5" cy="5" r="1.5" fill="currentColor" stroke="none" />
            <circle cx="19" cy="18" r="2" fill="#fde047" stroke="none" />
          </svg>
        );
      case "minesweeper":
        return <Bomb size={iconSize} className="text-white drop-shadow-xs" />;
      default:
        return <File size={iconSize} className="text-white drop-shadow-xs" />;
    }
  };

  return (
    <div
      className={`${boxClass} relative overflow-hidden flex items-center justify-center shadow-[0_8px_18px_rgba(0,0,0,0.28)] ring-1 ring-inset ring-white/40 shrink-0`}
      style={{
        background: `linear-gradient(155deg, ${accentFrom} 0%, ${accentTo} 100%)`,
      }}
    >
      {/* Liquid Glass top specular highlight */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[52%] bg-gradient-to-b from-white/32 to-transparent" />
      <div className="relative z-10 flex items-center justify-center">
        {renderGlyph()}
      </div>
    </div>
  );
}

export function FsEntryIcon({
  name,
  type,
  size = 24,
}: {
  name: string;
  type: "file" | "folder";
  size?: number;
}) {
  if (type === "folder") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-[0_4px_10px_rgba(0,122,255,0.28)]"
      >
        {/* macOS Sky Blue Liquid Glass Folder */}
        <path
          d="M6 12C6 9.79086 7.79086 8 10 8H18.3431C19.404 8 20.4214 8.42143 21.1716 9.17157L23.8284 11.8284C24.5786 12.5786 25.596 13 26.6569 13H38C40.2091 13 42 14.7909 42 17V36C42 38.2091 40.2091 40 38 40H10C7.79086 40 6 38.2091 6 36V12Z"
          fill="#2684FF"
        />
        <rect
          x="6"
          y="16"
          width="36"
          height="24"
          rx="4.5"
          fill="url(#macFolderGrad)"
        />
        <path
          d="M6 20.5C6 18.0147 8.01472 16 10.5 16H37.5C39.9853 16 42 18.0147 42 20.5V21.5H6V20.5Z"
          fill="rgba(255,255,255,0.28)"
        />
        <defs>
          <linearGradient
            id="macFolderGrad"
            x1="6"
            y1="16"
            x2="42"
            y2="40"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#70D0FF" />
            <stop offset="100%" stopColor="#0A84FF" />
          </linearGradient>
        </defs>
      </svg>
    );
  }
  const lower = name.toLowerCase();
  if (
    lower.endsWith(".png") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".webp") ||
    lower.endsWith(".gif") ||
    lower.endsWith(".svg")
  ) {
    return <FileImage size={size} className="text-emerald-400 shrink-0" />;
  }
  if (lower.endsWith(".pdf")) {
    return <FileType size={size} className="text-rose-400 shrink-0" />;
  }
  if (lower.endsWith(".json") || lower.endsWith(".js") || lower.endsWith(".ts")) {
    return <FileCode size={size} className="text-sky-400 shrink-0" />;
  }
  if (lower.endsWith(".txt") || lower.endsWith(".md") || lower.endsWith(".html") || lower.endsWith(".doc")) {
    return <FileText size={size} className="text-blue-300 shrink-0" />;
  }
  return <File size={size} className="text-slate-200 shrink-0" />;
}
