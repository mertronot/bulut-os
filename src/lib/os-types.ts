import type React from "react";

export const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3 MB per file
export const MAX_DESKTOP_QUOTA = 20 * 1024 * 1024; // 20 MB per desktop
export const DESKTOP_CODE_REGEX = /^[a-zA-Z0-9]{3,20}$/;

export type WallpaperId = "cosmic" | "aurora" | "sunrise" | "ocean" | "minimal";
export type ThemeMode = "dark" | "light";

export interface OsSettings {
  wallpaper: WallpaperId;
  theme: ThemeMode;
}

export const DEFAULT_SETTINGS: OsSettings = {
  wallpaper: "cosmic",
  theme: "dark",
};

export interface FsEntry {
  name: string;
  path: string; // relative to desktop root, e.g. "Belgeler/Merhaba.txt"
  type: "file" | "folder";
  size: number;
  updatedAt: string;
}

export interface FsListResponse {
  path: string;
  entries: FsEntry[];
  usedBytes: number;
  maxBytes: number;
}

export interface WindowState {
  id: string;
  appId: string;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  minimized: boolean;
  maximized: boolean;
  payload?: Record<string, unknown>;
}

export interface AppWindowProps {
  windowId: string;
  desktopCode: string;
  theme: ThemeMode;
  settings: OsSettings;
  onUpdateSettings: (next: Partial<OsSettings>) => Promise<void>;
  payload?: Record<string, unknown>;
  openApp: (
    appId: string,
    payload?: Record<string, unknown>,
    customTitle?: string
  ) => void;
  closeWindow: (windowId: string) => void;
  focusWindow: (windowId: string) => void;
  windows: WindowState[];
  uptimeSeconds: number;
}

export interface AppDefinition {
  id: string;
  title: string;
  description: string;
  category: "Sistem" | "Dosya ve Belge" | "Görsel" | "Yardımcı" | "Oyun";
  isCore?: boolean;
  defaultSize: { w: number; h: number };
  minSize: { w: number; h: number };
  iconKey: string;
  accentFrom: string;
  accentTo: string;
  component: React.ComponentType<AppWindowProps>;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateDesktopCodeClient(raw: string): string | null {
  const code = raw.trim();
  if (!DESKTOP_CODE_REGEX.test(code)) {
    return "Masaüstü kodu 3 ile 20 karakter arasında yalnızca İngilizce harf (a-z, A-Z) ve rakamlardan (0-9) oluşmalıdır.";
  }
  return null;
}
