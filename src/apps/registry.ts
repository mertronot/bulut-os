"use client";

import type { AppDefinition } from "@/lib/os-types";
import { FileExplorerApp } from "./FileExplorerApp";
import { TaskManagerApp } from "./TaskManagerApp";
import { NotepadApp } from "./NotepadApp";
import { PhotoEditorApp } from "./PhotoEditorApp";
import { PdfToolsApp } from "./PdfToolsApp";
import { CalculatorApp } from "./CalculatorApp";
import { QrGeneratorApp } from "./QrGeneratorApp";
import { PasswordGeneratorApp } from "./PasswordGeneratorApp";
import { JsonFormatterApp } from "./JsonFormatterApp";
import { TerminalApp } from "./TerminalApp";
import { SnakeApp } from "./SnakeApp";
import { MinesweeperApp } from "./MinesweeperApp";

/**
 * Tekil Uygulama Kayıt Listesi:
 * Masaüstü simgeleri, Uygulama Çekmecesi (Başlat) ve Görev Çubuğu buradan beslenir.
 * Yeni bir uygulama eklemek bu diziye bir satır ve bileşen eklemekten ibarettir.
 */
export const APPS: AppDefinition[] = [
  {
    id: "explorer",
    title: "Dosyalar",
    description: "Bulut dosya sistemi, klasörler, yükleme ve indirme",
    category: "Sistem",
    isCore: true,
    defaultSize: { w: 740, h: 480 },
    minSize: { w: 480, h: 320 },
    iconKey: "explorer",
    accentFrom: "#60A5FA",
    accentTo: "#007AFF",
    component: FileExplorerApp,
  },
  {
    id: "taskmgr",
    title: "Etkinlik İzleyici",
    description: "Açık pencereler, sistem durumu ve kaynak göstergesi",
    category: "Sistem",
    isCore: true,
    defaultSize: { w: 620, h: 460 },
    minSize: { w: 420, h: 320 },
    iconKey: "taskmgr",
    accentFrom: "#34D399",
    accentTo: "#059669",
    component: TaskManagerApp,
  },
  {
    id: "terminal",
    title: "Terminal",
    description: "Bulut dosya sistemini okuyan komut satırı",
    category: "Sistem",
    defaultSize: { w: 660, h: 420 },
    minSize: { w: 400, h: 280 },
    iconKey: "terminal",
    accentFrom: "#334155",
    accentTo: "#0F172A",
    component: TerminalApp,
  },
  {
    id: "photo",
    title: "Fotoğraf Editörü",
    description: "Tarayıcıda kırpma, döndürme ve renk filtreleri",
    category: "Görsel",
    defaultSize: { w: 840, h: 540 },
    minSize: { w: 560, h: 380 },
    iconKey: "photo",
    accentFrom: "#F472B6",
    accentTo: "#9333EA",
    component: PhotoEditorApp,
  },
  {
    id: "pdf",
    title: "PDF Birleştir / Böl",
    description: "Tarayıcıda PDF birleştirme ve sayfa ayırma",
    category: "Dosya ve Belge",
    defaultSize: { w: 700, h: 500 },
    minSize: { w: 480, h: 360 },
    iconKey: "pdf",
    accentFrom: "#FB7185",
    accentTo: "#E11D48",
    component: PdfToolsApp,
  },
  {
    id: "notepad",
    title: "Kelime İşlemci",
    description: "Word tarzı şerit menülü zengin metin ve belge editörü",
    category: "Dosya ve Belge",
    defaultSize: { w: 880, h: 580 },
    minSize: { w: 580, h: 400 },
    iconKey: "notepad",
    accentFrom: "#38BDF8",
    accentTo: "#2563EB",
    component: NotepadApp,
  },
  {
    id: "calculator",
    title: "Hesap Makinesi",
    description: "Dört işlem ve bilimsel kısayollar",
    category: "Yardımcı",
    defaultSize: { w: 340, h: 460 },
    minSize: { w: 300, h: 400 },
    iconKey: "calculator",
    accentFrom: "#64748B",
    accentTo: "#1E293B",
    component: CalculatorApp,
  },
  {
    id: "qr",
    title: "QR Kod Üretici",
    description: "Metin ve bağlantılardan özelleştirilebilir QR kod",
    category: "Yardımcı",
    defaultSize: { w: 500, h: 520 },
    minSize: { w: 380, h: 400 },
    iconKey: "qr",
    accentFrom: "#2DD4BF",
    accentTo: "#0D9488",
    component: QrGeneratorApp,
  },
  {
    id: "password",
    title: "Parola Üretici",
    description: "Kriptografik güvenli rastgele parola oluşturucu",
    category: "Yardımcı",
    defaultSize: { w: 440, h: 380 },
    minSize: { w: 360, h: 320 },
    iconKey: "password",
    accentFrom: "#A78BFA",
    accentTo: "#6D28D9",
    component: PasswordGeneratorApp,
  },
  {
    id: "json",
    title: "JSON Biçimlendirici",
    description: "JSON doğrulama, girintileme ve küçültme",
    category: "Yardımcı",
    defaultSize: { w: 640, h: 460 },
    minSize: { w: 420, h: 320 },
    iconKey: "json",
    accentFrom: "#FBBF24",
    accentTo: "#D97706",
    component: JsonFormatterApp,
  },
  {
    id: "snake",
    title: "Yılan Oyunu",
    description: "Klasik ızgaralı yılan oyunu ve rekor takibi",
    category: "Oyun",
    defaultSize: { w: 460, h: 540 },
    minSize: { w: 380, h: 460 },
    iconKey: "snake",
    accentFrom: "#4ADE80",
    accentTo: "#16A34A",
    component: SnakeApp,
  },
  {
    id: "minesweeper",
    title: "Mayın Tarlası",
    description: "Başlangıç, orta ve zor seviyelerde mayın tarlası",
    category: "Oyun",
    defaultSize: { w: 540, h: 540 },
    minSize: { w: 420, h: 420 },
    iconKey: "minesweeper",
    accentFrom: "#FB923C",
    accentTo: "#EA580C",
    component: MinesweeperApp,
  },
];

export function getAppById(id: string): AppDefinition | undefined {
  return APPS.find((app) => app.id === id);
}
