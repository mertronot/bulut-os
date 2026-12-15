import type { WallpaperId } from "./os-types";

export interface WallpaperDef {
  id: WallpaperId;
  name: string;
  previewBg: string;
  backgroundStyle: string;
  overlaySvg: string;
}

export const WALLPAPERS: WallpaperDef[] = [
  {
    id: "cosmic",
    name: "Tahoe Camı",
    previewBg: "linear-gradient(135deg, #38bdf8 0%, #0ea5e9 45%, #818cf8 100%)",
    backgroundStyle:
      "radial-gradient(circle at 20% 25%, rgba(125, 211, 252, 0.55) 0%, transparent 48%), radial-gradient(circle at 82% 72%, rgba(167, 139, 250, 0.45) 0%, transparent 50%), radial-gradient(circle at 52% 45%, rgba(45, 212, 191, 0.32) 0%, transparent 55%), linear-gradient(145deg, #0c4a6e 0%, #0284c7 46%, #4338ca 100%)",
    overlaySvg: `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="rgba(255,255,255,0.22)"/><stop offset="100%" stop-color="rgba(255,255,255,0.02)"/></linearGradient></defs><path d="M-40 520 C 280 340, 620 620, 980 410 C 1280 230, 1460 360, 1640 260 L 1640 900 L -40 900 Z" fill="url(#g1)"/><path d="M-40 660 C 340 520, 740 760, 1140 560 C 1380 440, 1520 530, 1640 480 L 1640 900 L -40 900 Z" fill="rgba(255,255,255,0.09)"/><circle cx="1240" cy="220" r="190" fill="rgba(255,255,255,0.07)"/></svg>`
    )}`,
  },
  {
    id: "aurora",
    name: "Kuzey Camı",
    previewBg: "linear-gradient(135deg, #2dd4bf 0%, #0ea5e9 52%, #1e293b 100%)",
    backgroundStyle:
      "radial-gradient(ellipse at 28% 22%, rgba(94, 234, 212, 0.45) 0%, transparent 52%), radial-gradient(ellipse at 78% 65%, rgba(56, 189, 248, 0.42) 0%, transparent 50%), linear-gradient(155deg, #042f2e 0%, #0f766e 48%, #1e3a8a 100%)",
    overlaySvg: `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><path d="M0 320 C 340 160, 640 420, 1020 210 C 1280 70, 1460 250, 1600 160 L 1600 480 C 1260 340, 920 560, 620 400 C 320 260, 150 430, 0 470 Z" fill="rgba(255,255,255,0.12)"/><path d="M0 680 C 420 560, 860 760, 1600 610 L 1600 900 L 0 900 Z" fill="rgba(15,23,42,0.22)"/></svg>`
    )}`,
  },
  {
    id: "sunrise",
    name: "Altın Sahil",
    previewBg: "linear-gradient(135deg, #fda4af 0%, #f472b6 45%, #38bdf8 100%)",
    backgroundStyle:
      "radial-gradient(circle at 70% 24%, rgba(253, 186, 116, 0.55) 0%, transparent 45%), radial-gradient(circle at 25% 75%, rgba(244, 114, 182, 0.4) 0%, transparent 50%), linear-gradient(145deg, #1e3a8a 0%, #7e22ce 48%, #ec4899 100%)",
    overlaySvg: `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><circle cx="1120" cy="230" r="140" fill="rgba(255,255,255,0.18)"/><path d="M0 640 Q 380 500 780 620 T 1600 540 L 1600 900 L 0 900 Z" fill="rgba(255,255,255,0.12)"/><path d="M0 740 Q 480 650 980 740 T 1600 690 L 1600 900 L 0 900 Z" fill="rgba(30,27,75,0.25)"/></svg>`
    )}`,
  },
  {
    id: "ocean",
    name: "Pasifik Derinliği",
    previewBg: "linear-gradient(135deg, #0284c7 0%, #2563eb 50%, #1e1b4b 100%)",
    backgroundStyle:
      "radial-gradient(circle at 25% 20%, rgba(103, 232, 249, 0.42) 0%, transparent 46%), radial-gradient(circle at 80% 80%, rgba(59, 130, 246, 0.45) 0%, transparent 52%), linear-gradient(135deg, #082f49 0%, #0369a1 48%, #1e3a8a 100%)",
    overlaySvg: `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><path d="M0 500 C 360 390, 740 620, 1140 480 C 1380 390, 1500 470, 1600 440 L 1600 900 L 0 900 Z" fill="rgba(255,255,255,0.1)"/><path d="M0 650 C 420 560, 860 740, 1280 620 C 1450 570, 1540 610, 1600 600 L 1600 900 L 0 900 Z" fill="rgba(8,47,73,0.3)"/></svg>`
    )}`,
  },
  {
    id: "minimal",
    name: "Gümüş Şeffaf",
    previewBg: "linear-gradient(135deg, #e0f2fe 0%, #94a3b8 50%, #3b82f6 100%)",
    backgroundStyle:
      "radial-gradient(circle at 76% 24%, rgba(56, 189, 248, 0.35) 0%, transparent 45%), radial-gradient(circle at 22% 78%, rgba(196, 181, 253, 0.35) 0%, transparent 50%), linear-gradient(135deg, #64748b 0%, #475569 45%, #1e293b 100%)",
    overlaySvg: `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><polygon points="0,0 560,0 280,460" fill="rgba(255,255,255,0.09)"/><polygon points="1600,0 1080,0 1380,500" fill="rgba(255,255,255,0.11)"/><polygon points="740,900 1160,420 1600,900" fill="rgba(125,211,252,0.12)"/></svg>`
    )}`,
  },
];

export function getWallpaper(id: WallpaperId): WallpaperDef {
  return WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0];
}
