"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Calendar,
  ChevronDown,
  Code,
  Download,
  Eraser,
  FilePlus,
  FileText,
  FolderOpen,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Image as ImageIcon,
  Indent,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Outdent,
  Printer,
  Quote,
  Redo2,
  Replace,
  Ruler,
  Save,
  SaveAll,
  Search,
  SeparatorHorizontal,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  Underline,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { AppWindowProps } from "@/lib/os-types";
import {
  getDownloadUrl,
  readTextFromFs,
  saveTextToFs,
} from "@/lib/fs-client";
import { RemoteFilePicker } from "@/components/os/RemoteFilePicker";

type RibbonTab = "dosya" | "giris" | "ekle" | "duzen" | "gorunum";
type MarginPreset = "narrow" | "normal" | "wide";
type PaperTone = "white" | "cream" | "night";

const FONT_FAMILIES = [
  "Calibri, sans-serif",
  "Arial, sans-serif",
  "Times New Roman, serif",
  "Georgia, serif",
  "Verdana, sans-serif",
  "Courier New, monospace",
  "Segoe UI, sans-serif",
];

const FONT_SIZES: { label: string; execVal: string; pt: number }[] = [
  { label: "9", execVal: "2", pt: 9 },
  { label: "11", execVal: "3", pt: 11 },
  { label: "14", execVal: "4", pt: 14 },
  { label: "18", execVal: "5", pt: 18 },
  { label: "24", execVal: "6", pt: 24 },
  { label: "36", execVal: "7", pt: 36 },
];

const MARGIN_PX: Record<MarginPreset, number> = {
  narrow: 32,
  normal: 64,
  wide: 96,
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function plainTextToHtml(text: string): string {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  return lines
    .map((line) => (line.trim() === "" ? "<p><br></p>" : `<p>${escapeHtml(line)}</p>`))
    .join("");
}

function extractSafeBodyHtml(raw: string): string {
  const withoutScripts = raw.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");
  const bodyMatch = withoutScripts.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  return bodyMatch ? bodyMatch[1] : withoutScripts;
}

function wrapAsWordHtml(
  title: string,
  bodyHtml: string,
  headerText: string,
  footerText: string,
  forDoc = false
): string {
  const headerBlock = headerText
    ? `<div style="font-size:10pt;color:#64748b;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:16px;">${escapeHtml(headerText)}</div>`
    : "";
  const footerBlock = footerText
    ? `<div style="font-size:10pt;color:#64748b;border-top:1px solid #e2e8f0;padding-top:6px;margin-top:24px;">${escapeHtml(footerText)}</div>`
    : "";

  const xmlns = forDoc
    ? `xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"`
    : "";

  return `<!DOCTYPE html>
<html ${xmlns} lang="tr">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #1e293b; max-width: 780px; margin: 24px auto; }
  table { border-collapse: collapse; width: 100%; margin: 12px 0; }
  td, th { border: 1px solid #94a3b8; padding: 6px 10px; }
  blockquote { border-left: 4px solid #2563eb; margin: 10px 0; padding: 6px 14px; background: #f8fafc; color: #334155; }
  pre { background: #f1f5f9; padding: 10px 12px; border-radius: 6px; font-family: Consolas, monospace; }
  img { max-width: 100%; height: auto; }
</style>
</head>
<body>
${headerBlock}
${bodyHtml}
${footerBlock}
</body>
</html>`;
}

export function NotepadApp({ desktopCode, theme, payload }: AppWindowProps) {
  const initialPath =
    typeof payload?.filePath === "string" ? payload.filePath : null;

  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const localFileInputRef = useRef<HTMLInputElement>(null);
  const localImgInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<RibbonTab>("giris");
  const [filePath, setFilePath] = useState<string | null>(initialPath);
  const [dirty, setDirty] = useState<boolean>(false);
  const [status, setStatus] = useState<string>(
    initialPath ? "Belge yükleniyor..." : "Yeni Word Belgesi"
  );
  const [error, setError] = useState<string | null>(null);

  // Document metrics
  const [stats, setStats] = useState({
    words: 0,
    chars: 0,
    paragraphs: 1,
    pages: 1,
  });

  // Formatting toolbar states
  const [fontFamily, setFontFamily] = useState<string>(FONT_FAMILIES[0]);
  const [fontSizeVal, setFontSizeVal] = useState<string>("3");
  const [textColor, setTextColor] = useState<string>("#1e293b");
  const [hiliteColor, setHiliteColor] = useState<string>("#fef08a");
  const [lineHeight, setLineHeight] = useState<string>("1.5");
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    ul: false,
    ol: false,
  });

  // Page & View settings
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    "portrait"
  );
  const [marginPreset, setMarginPreset] = useState<MarginPreset>("normal");
  const [paperTone, setPaperTone] = useState<PaperTone>("white");
  const [pageView, setPageView] = useState<"page" | "web">("page");
  const [showRuler, setShowRuler] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(100);
  const [showHeaderFooter, setShowHeaderFooter] = useState<boolean>(false);
  const [headerText, setHeaderText] = useState<string>("");
  const [footerText, setFooterText] = useState<string>("");

  // Popups / Modals
  const [showPicker, setShowPicker] = useState<"doc" | "img" | null>(null);
  const [showSaveAs, setShowSaveAs] = useState<boolean>(false);
  const [saveFolder, setSaveFolder] = useState<string>("Belgeler");
  const [saveFilename, setSaveFilename] = useState<string>("yeni-belge.html");

  const [showFindBar, setShowFindBar] = useState<boolean>(false);
  const [findQuery, setFindQuery] = useState<string>("");
  const [replaceQuery, setReplaceQuery] = useState<string>("");

  const [showTableModal, setShowTableModal] = useState<boolean>(false);
  const [tableRows, setTableRows] = useState<number>(3);
  const [tableCols, setTableCols] = useState<number>(3);

  const [showLinkModal, setShowLinkModal] = useState<boolean>(false);
  const [linkUrl, setLinkUrl] = useState<string>("https://");
  const [linkLabel, setLinkLabel] = useState<string>("");

  const updateStats = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const text = el.innerText || "";
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = text.replace(/\n/g, "").length;
    const paragraphs = Math.max(
      1,
      trimmed ? trimmed.split(/\n+/).length : 1
    );
    const pages = Math.max(1, Math.ceil(el.scrollHeight / 1040));
    setStats({ words, chars, paragraphs, pages });
  }, []);

  const syncFormatState = useCallback(() => {
    try {
      const sel = window.getSelection();
      if (
        sel &&
        sel.rangeCount > 0 &&
        editorRef.current?.contains(sel.anchorNode)
      ) {
        savedRangeRef.current = sel.getRangeAt(0).cloneRange();
      }
      setActiveFormats({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strike: document.queryCommandState("strikeThrough"),
        ul: document.queryCommandState("insertUnorderedList"),
        ol: document.queryCommandState("insertOrderedList"),
      });
    } catch {
      // queryCommandState may throw if editor is not active
    }
  }, []);

  const restoreSelection = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const range = savedRangeRef.current;
    if (range && el.contains(range.commonAncestorContainer)) {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
  }, []);

  const exec = useCallback(
    (command: string, value?: string) => {
      restoreSelection();
      document.execCommand(command, false, value);
      setDirty(true);
      updateStats();
      syncFormatState();
    },
    [restoreSelection, updateStats, syncFormatState]
  );

  const loadRawContentIntoEditor = useCallback(
    (raw: string, nameOrPath: string) => {
      const el = editorRef.current;
      if (!el) return;
      const lower = nameOrPath.toLowerCase();
      if (
        lower.endsWith(".html") ||
        lower.endsWith(".htm") ||
        lower.endsWith(".doc")
      ) {
        el.innerHTML = extractSafeBodyHtml(raw);
      } else {
        el.innerHTML = plainTextToHtml(raw);
      }
      updateStats();
    },
    [updateStats]
  );

  // Load initial file if opened from File Explorer / Desktop
  useEffect(() => {
    if (!initialPath) return;
    let cancelled = false;
    readTextFromFs(desktopCode, initialPath)
      .then((text) => {
        if (cancelled) return;
        loadRawContentIntoEditor(text, initialPath);
        setFilePath(initialPath);
        setDirty(false);
        setStatus(`Açıldı: ${initialPath}`);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Dosya okunamadı.");
        setStatus("Hata");
      });
    return () => {
      cancelled = true;
    };
  }, [desktopCode, initialPath, loadRawContentIntoEditor]);

  const handleOpenRemoteDoc = async (path: string) => {
    setShowPicker(null);
    setError(null);
    setStatus("Açılıyor...");
    try {
      const text = await readTextFromFs(desktopCode, path);
      loadRawContentIntoEditor(text, path);
      setFilePath(path);
      setDirty(false);
      setStatus(`Açıldı: ${path}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dosya okunamadı.");
    }
  };

  const handleInsertRemoteImage = (path: string) => {
    setShowPicker(null);
    const url = getDownloadUrl(desktopCode, path, true);
    exec(
      "insertHTML",
      `<img src="${url}" alt="Görsel" style="max-width:100%;border-radius:6px;margin:8px 0;" />`
    );
    setStatus(`Görsel eklendi: ${path}`);
  };

  const applyTemplate = (kind: "blank" | "report" | "letter") => {
    const el = editorRef.current;
    if (!el) return;
    if (kind === "blank") {
      el.innerHTML = "<p><br></p>";
      setStatus("Yeni boş belge oluşturuldu.");
    } else if (kind === "report") {
      el.innerHTML = `
        <h1 style="font-size:22pt;font-weight:bold;color:#1e3a8a;margin-bottom:6px;">Proje / Ders Raporu Başlığı</h1>
        <p style="color:#64748b;font-size:10pt;margin-bottom:16px;">Hazırlayan: Öğrenci Adı • Tarih: ${new Date().toLocaleDateString("tr-TR")}</p>
        <hr style="border:none;border-top:1px solid #cbd5e1;margin:12px 0;" />
        <h2 style="font-size:15pt;font-weight:bold;color:#0f172a;margin-top:14px;">1. Giriş ve Amaç</h2>
        <p>Bu bölümde çalışmanın temel amacı ve kapsamı açıklanır.</p>
        <h2 style="font-size:15pt;font-weight:bold;color:#0f172a;margin-top:14px;">2. Bulgular ve Değerlendirme</h2>
        <ul><li>Birinci madde</li><li>İkinci madde</li></ul>
      `;
      setStatus("Rapor şablonu yüklendi.");
    } else {
      el.innerHTML = `
        <p style="text-align:right;">${new Date().toLocaleDateString("tr-TR")}</p>
        <h2 style="text-align:center;font-size:14pt;font-weight:bold;margin:16px 0;">İLGİLİ MAKAMA</h2>
        <p>Sayın Yetkili,</p>
        <p>Bu belge talebimi/başvurumu iletmek amacıyla hazırlanmıştır. Gereğinin yapılmasını saygılarımla arz ederim.</p>
        <p style="margin-top:28px;text-align:right;"><strong>Ad Soyad</strong><br/>İmza</p>
      `;
      setStatus("Dilekçe şablonu yüklendi.");
    }
    setFilePath(null);
    setDirty(true);
    updateStats();
    setTab("giris");
  };

  const doSaveToCloud = async (folder: string, filename: string) => {
    const el = editorRef.current;
    if (!el) return;
    setError(null);
    setStatus("Buluta kaydediliyor...");

    const lower = filename.toLowerCase();
    const payloadStr = lower.endsWith(".txt")
      ? el.innerText
      : wrapAsWordHtml(
          filename,
          el.innerHTML,
          showHeaderFooter ? headerText : "",
          showHeaderFooter ? footerText : "",
          lower.endsWith(".doc")
        );

    try {
      const res = await saveTextToFs(desktopCode, folder, filename, payloadStr);
      setFilePath(res.entry.path);
      setDirty(false);
      setShowSaveAs(false);
      setStatus(`Buluta kaydedildi: ${res.entry.path}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kaydedilemedi.");
      setStatus("Kayıt hatası");
    }
  };

  const handleSave = () => {
    if (!filePath) {
      setSaveFolder("Belgeler");
      setSaveFilename("yeni-belge.html");
      setShowSaveAs(true);
      return;
    }
    const idx = filePath.lastIndexOf("/");
    const folder = idx === -1 ? "" : filePath.slice(0, idx);
    const filename = idx === -1 ? filePath : filePath.slice(idx + 1);
    doSaveToCloud(folder, filename);
  };

  const handleDownloadAs = (ext: "doc" | "html" | "txt") => {
    const el = editorRef.current;
    if (!el) return;
    const baseName = (filePath?.split("/").pop() || "belge").replace(
      /\.[^.]+$/,
      ""
    );
    const outName = `${baseName}.${ext}`;

    let blob: Blob;
    if (ext === "txt") {
      blob = new Blob([el.innerText], { type: "text/plain;charset=utf-8" });
    } else if (ext === "doc") {
      const html = wrapAsWordHtml(
        baseName,
        el.innerHTML,
        showHeaderFooter ? headerText : "",
        showHeaderFooter ? footerText : "",
        true
      );
      blob = new Blob(["\ufeff", html], {
        type: "application/msword;charset=utf-8",
      });
    } else {
      const html = wrapAsWordHtml(
        baseName,
        el.innerHTML,
        showHeaderFooter ? headerText : "",
        showHeaderFooter ? footerText : "",
        false
      );
      blob = new Blob([html], { type: "text/html;charset=utf-8" });
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = outName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatus(`İndirildi: ${outName}`);
  };

  const handlePrint = () => {
    const el = editorRef.current;
    if (!el) return;
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      return;
    }
    doc.open();
    doc.write(
      wrapAsWordHtml(
        filePath || "Belge",
        el.innerHTML,
        showHeaderFooter ? headerText : "",
        showHeaderFooter ? footerText : "",
        false
      )
    );
    doc.close();
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 1000);
  };

  const insertTable = () => {
    const r = Math.max(1, Math.min(12, tableRows));
    const c = Math.max(1, Math.min(10, tableCols));
    let rowsHtml = "";
    for (let i = 0; i < r; i++) {
      let cells = "";
      for (let j = 0; j < c; j++) {
        cells +=
          i === 0
            ? `<th style="border:1px solid #94a3b8;padding:6px 10px;background:#f1f5f9;font-weight:600;">Başlık ${j + 1}</th>`
            : `<td style="border:1px solid #94a3b8;padding:6px 10px;">Hücre</td>`;
      }
      rowsHtml += `<tr>${cells}</tr>`;
    }
    exec(
      "insertHTML",
      `<table style="border-collapse:collapse;width:100%;margin:10px 0;"><tbody>${rowsHtml}</tbody></table><p><br></p>`
    );
    setShowTableModal(false);
  };

  const insertLink = () => {
    const url = linkUrl.trim();
    if (!url) return;
    if (linkLabel.trim()) {
      exec(
        "insertHTML",
        `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="color:#2563eb;text-decoration:underline;">${escapeHtml(linkLabel.trim())}</a>`
      );
    } else {
      exec("createLink", url);
    }
    setShowLinkModal(false);
  };

  const handleLocalDocUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        loadRawContentIntoEditor(reader.result, file.name);
        setFilePath(null);
        setDirty(true);
        setStatus(`Yerelden açıldı: ${file.name}`);
      }
    };
    reader.readAsText(file);
  };

  const handleLocalImageInsert = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        exec(
          "insertHTML",
          `<img src="${reader.result}" alt="${escapeHtml(file.name)}" style="max-width:100%;border-radius:6px;margin:8px 0;" />`
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const replaceAllText = () => {
    const el = editorRef.current;
    if (!el || !findQuery) return;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "g");
    const count = (el.innerText.match(regex) || []).length;
    if (count === 0) {
      setStatus(`"${findQuery}" bulunamadı.`);
      return;
    }
    // Walk text nodes so we never corrupt HTML tags/attributes
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    let cur = walker.nextNode();
    while (cur) {
      nodes.push(cur as Text);
      cur = walker.nextNode();
    }
    for (const node of nodes) {
      if (node.nodeValue && regex.test(node.nodeValue)) {
        node.nodeValue = node.nodeValue.replace(regex, replaceQuery);
      }
    }
    setDirty(true);
    updateStats();
    setStatus(`${count} eşleşme değiştirildi.`);
  };

  const findNext = () => {
    if (!findQuery) return;
    const win = window as unknown as {
      find?: (
        str: string,
        caseSensitive?: boolean,
        backwards?: boolean,
        wrapAround?: boolean
      ) => boolean;
    };
    if (typeof win.find === "function") {
      const ok = win.find(findQuery, false, false, true);
      setStatus(
        ok ? `"${findQuery}" bulundu.` : `"${findQuery}" bulunamadı.`
      );
    }
  };

  const isDark = theme === "dark";
  const pageWidthPx =
    pageView === "web"
      ? "100%"
      : orientation === "portrait"
      ? "794px"
      : "1123px";

  const paperStyles: Record<PaperTone, string> = {
    white: "bg-white text-slate-900",
    cream: "bg-[#fbf6ea] text-stone-900",
    night: "bg-[#1c1b22] text-stone-100",
  };

  const toolBtn = (active = false) =>
    `p-1.5 rounded-md transition cursor-pointer flex items-center justify-center ${
      active
        ? "bg-[#2b579a] text-white"
        : isDark
        ? "hover:bg-white/10 text-stone-200"
        : "hover:bg-black/8 text-stone-800"
    }`;

  return (
    <div
      className={`relative flex flex-col h-full text-xs ${
        isDark ? "bg-[#1e1e1e] text-stone-100" : "bg-[#f3f2f1] text-stone-900"
      }`}
    >
      {/* Word-style Top Blue/Aubergine Ribbon Header */}
      <div
        className={`flex items-center justify-between px-3 pt-1.5 border-b ${
          isDark
            ? "bg-[#252526] border-white/10"
            : "bg-[#2b579a] text-white border-[#1f4277]"
        }`}
      >
        <div className="flex items-center gap-1">
          {/* Quick Save / Undo / Redo */}
          <div className="flex items-center gap-0.5 mr-2 pb-1">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleSave}
              title="Buluta Kaydet (Ctrl+S)"
              className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
            >
              <Save size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("undo")}
              title="Geri Al (Ctrl+Z)"
              className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
            >
              <Undo2 size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("redo")}
              title="Yinele (Ctrl+Y)"
              className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
            >
              <Redo2 size={14} />
            </button>
          </div>

          {/* Ribbon Tabs */}
          {(
            [
              { id: "dosya", label: "Dosya" },
              { id: "giris", label: "Giriş" },
              { id: "ekle", label: "Ekle" },
              { id: "duzen", label: "Sayfa Düzeni" },
              { id: "gorunum", label: "Görünüm" },
            ] as { id: RibbonTab; label: string }[]
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-t-lg text-[11px] font-semibold transition cursor-pointer ${
                  active
                    ? isDark
                      ? "bg-[#323233] text-white border-t-2 border-[#E95420]"
                      : "bg-[#f3f2f1] text-[#2b579a]"
                    : "hover:bg-white/12 opacity-85"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pb-1 text-[11px]">
          {dirty && (
            <span
              className="w-2 h-2 rounded-full bg-amber-400"
              title="Kaydedilmemiş değişiklik"
            />
          )}
          <span className="truncate max-w-[180px] font-mono opacity-90">
            {filePath ?? "Yeni-Belge.html"}
          </span>
        </div>
      </div>

      {/* Ribbon Content Bar */}
      <div
        className={`flex flex-wrap items-center gap-1.5 px-3 py-2 border-b ${
          isDark
            ? "bg-[#323233] border-white/10"
            : "bg-[#f3f2f1] border-stone-300"
        }`}
      >
        {tab === "dosya" && (
          <>
            <button
              type="button"
              onClick={() => applyTemplate("blank")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <FilePlus size={14} />
              Boş Belge
            </button>
            <button
              type="button"
              onClick={() => applyTemplate("report")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <FileText size={14} />
              Rapor Şablonu
            </button>
            <button
              type="button"
              onClick={() => applyTemplate("letter")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <FileText size={14} />
              Dilekçe Şablonu
            </button>

            <div className="h-5 w-px bg-stone-500/30 mx-1" />

            <button
              type="button"
              onClick={() => setShowPicker("doc")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <FolderOpen size={14} />
              Buluttan Aç
            </button>
            <button
              type="button"
              onClick={() => localFileInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <Upload size={14} />
              Bilgisayardan Aç
            </button>
            <input
              ref={localFileInputRef}
              type="file"
              accept=".html,.htm,.doc,.txt,.md"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleLocalDocUpload(f);
                e.target.value = "";
              }}
            />

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium bg-[#2b579a] hover:bg-[#3468b8] text-white cursor-pointer"
            >
              <Save size={14} />
              Buluta Kaydet
            </button>
            <button
              type="button"
              onClick={() => {
                if (filePath) {
                  const idx = filePath.lastIndexOf("/");
                  setSaveFolder(idx === -1 ? "" : filePath.slice(0, idx));
                  setSaveFilename(idx === -1 ? filePath : filePath.slice(idx + 1));
                }
                setShowSaveAs(true);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <SaveAll size={14} />
              Farklı Kaydet
            </button>

            <div className="h-5 w-px bg-stone-500/30 mx-1" />

            <button
              type="button"
              onClick={() => handleDownloadAs("doc")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
            >
              <Download size={14} />
              Word (.doc) İndir
            </button>
            <button
              type="button"
              onClick={() => handleDownloadAs("html")}
              className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              .html İndir
            </button>
            <button
              type="button"
              onClick={() => handleDownloadAs("txt")}
              className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              .txt İndir
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <Printer size={14} />
              Yazdır / PDF
            </button>
          </>
        )}

        {tab === "giris" && (
          <>
            {/* Font Family & Size */}
            <select
              value={fontFamily}
              onMouseDown={() => syncFormatState()}
              onChange={(e) => {
                setFontFamily(e.target.value);
                exec("fontName", e.target.value);
              }}
              className={`px-2 py-1 rounded border text-[11px] outline-none ${
                isDark
                  ? "bg-[#1e1e1e] border-white/15"
                  : "bg-white border-stone-300"
              }`}
            >
              {FONT_FAMILIES.map((f) => (
                <option key={f} value={f}>
                  {f.split(",")[0]}
                </option>
              ))}
            </select>

            <select
              value={fontSizeVal}
              onMouseDown={() => syncFormatState()}
              onChange={(e) => {
                setFontSizeVal(e.target.value);
                exec("fontSize", e.target.value);
              }}
              className={`px-2 py-1 rounded border text-[11px] outline-none w-14 ${
                isDark
                  ? "bg-[#1e1e1e] border-white/15"
                  : "bg-white border-stone-300"
              }`}
            >
              {FONT_SIZES.map((s) => (
                <option key={s.execVal} value={s.execVal}>
                  {s.pt} pt
                </option>
              ))}
            </select>

            <div className="h-5 w-px bg-stone-500/30 mx-0.5" />

            {/* Bold / Italic / Underline / Strike / Sub / Super / Clear */}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("bold")}
              title="Kalın (Ctrl+B)"
              className={toolBtn(activeFormats.bold)}
            >
              <Bold size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("italic")}
              title="İtalik (Ctrl+I)"
              className={toolBtn(activeFormats.italic)}
            >
              <Italic size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("underline")}
              title="Altı Çizili (Ctrl+U)"
              className={toolBtn(activeFormats.underline)}
            >
              <Underline size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("strikeThrough")}
              title="Üstü Çizili"
              className={toolBtn(activeFormats.strike)}
            >
              <Strikethrough size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("subscript")}
              title="Alt Simge"
              className={toolBtn()}
            >
              <Subscript size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("superscript")}
              title="Üst Simge"
              className={toolBtn()}
            >
              <Superscript size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("removeFormat")}
              title="Biçimlendirmeyi Temizle"
              className={toolBtn()}
            >
              <Eraser size={14} />
            </button>

            {/* Colors */}
            <label
              title="Yazı Tipi Rengi"
              className={`inline-flex items-center gap-1 px-1.5 py-1 rounded cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <span className="font-bold text-[12px] underline" style={{ textDecorationColor: textColor }}>
                A
              </span>
              <input
                type="color"
                value={textColor}
                onChange={(e) => {
                  setTextColor(e.target.value);
                  exec("foreColor", e.target.value);
                }}
                className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
              />
            </label>

            <label
              title="Metin Vurgu Rengi"
              className={`inline-flex items-center gap-1 px-1.5 py-1 rounded cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <Highlighter size={13} />
              <input
                type="color"
                value={hiliteColor}
                onChange={(e) => {
                  setHiliteColor(e.target.value);
                  exec("hiliteColor", e.target.value);
                }}
                className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
              />
            </label>

            <div className="h-5 w-px bg-stone-500/30 mx-0.5" />

            {/* Alignment & Lists */}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("justifyLeft")}
              title="Sola Hizala"
              className={toolBtn()}
            >
              <AlignLeft size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("justifyCenter")}
              title="Ortala"
              className={toolBtn()}
            >
              <AlignCenter size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("justifyRight")}
              title="Sağa Hizala"
              className={toolBtn()}
            >
              <AlignRight size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("justifyFull")}
              title="İki Yana Yasla"
              className={toolBtn()}
            >
              <AlignJustify size={14} />
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("insertUnorderedList")}
              title="Madde İşaretli Liste"
              className={toolBtn(activeFormats.ul)}
            >
              <List size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("insertOrderedList")}
              title="Numaralı Liste"
              className={toolBtn(activeFormats.ol)}
            >
              <ListOrdered size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("outdent")}
              title="Girintiyi Azalt"
              className={toolBtn()}
            >
              <Outdent size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("indent")}
              title="Girintiyi Artır"
              className={toolBtn()}
            >
              <Indent size={14} />
            </button>

            {/* Line spacing */}
            <select
              value={lineHeight}
              onChange={(e) => setLineHeight(e.target.value)}
              title="Satır Aralığı"
              className={`px-1.5 py-1 rounded border text-[11px] outline-none ${
                isDark
                  ? "bg-[#1e1e1e] border-white/15"
                  : "bg-white border-stone-300"
              }`}
            >
              <option value="1.15">Satır: 1.15</option>
              <option value="1.5">Satır: 1.5</option>
              <option value="2">Satır: 2.0</option>
            </select>

            <div className="h-5 w-px bg-stone-500/30 mx-0.5" />

            {/* Word Styles */}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("formatBlock", "p")}
              title="Normal Metin"
              className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              Normal
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("formatBlock", "h1")}
              title="Başlık 1"
              className={toolBtn()}
            >
              <Heading1 size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("formatBlock", "h2")}
              title="Başlık 2"
              className={toolBtn()}
            >
              <Heading2 size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("formatBlock", "h3")}
              title="Başlık 3"
              className={toolBtn()}
            >
              <Heading3 size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("formatBlock", "blockquote")}
              title="Alıntı"
              className={toolBtn()}
            >
              <Quote size={14} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("formatBlock", "pre")}
              title="Kod Bloğu"
              className={toolBtn()}
            >
              <Code size={14} />
            </button>

            <button
              type="button"
              onClick={() => setShowFindBar((s) => !s)}
              title="Bul ve Değiştir (Ctrl+F)"
              className={`ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium cursor-pointer ${
                showFindBar
                  ? "bg-[#2b579a] text-white"
                  : isDark
                  ? "hover:bg-white/10"
                  : "hover:bg-black/8"
              }`}
            >
              <Search size={13} />
              Bul & Değiştir
            </button>
          </>
        )}

        {tab === "ekle" && (
          <>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                syncFormatState();
                setShowTableModal(true);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <Table size={14} />
              Tablo Ekle
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                syncFormatState();
                localImgInputRef.current?.click();
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <ImageIcon size={14} />
              Bilgisayardan Resim
            </button>
            <input
              ref={localImgInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleLocalImageInsert(f);
                e.target.value = "";
              }}
            />

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                syncFormatState();
                setShowPicker("img");
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <FolderOpen size={14} />
              Buluttan Resim
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                syncFormatState();
                setLinkLabel("");
                setLinkUrl("https://");
                setShowLinkModal(true);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <Link2 size={14} />
              Bağlantı Ekle
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("insertHorizontalRule")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <Minus size={14} />
              Yatay Çizgi
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                exec(
                  "insertHTML",
                  `<div style="page-break-after:always;border-top:1px dashed #94a3b8;margin:18px 0;text-align:center;font-size:9pt;color:#64748b;">— Sayfa Sonu —</div><p><br></p>`
                )
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <SeparatorHorizontal size={14} />
              Sayfa Sonu
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                exec("insertText", new Date().toLocaleString("tr-TR"))
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                isDark ? "hover:bg-white/10" : "hover:bg-black/8"
              }`}
            >
              <Calendar size={14} />
              Tarih & Saat
            </button>
          </>
        )}

        {tab === "duzen" && (
          <>
            <span className="opacity-70">Yönlendirme:</span>
            <select
              value={orientation}
              onChange={(e) =>
                setOrientation(e.target.value as "portrait" | "landscape")
              }
              className={`px-2 py-1 rounded border outline-none ${
                isDark
                  ? "bg-[#1e1e1e] border-white/15"
                  : "bg-white border-stone-300"
              }`}
            >
              <option value="portrait">Dikey A4</option>
              <option value="landscape">Yatay A4</option>
            </select>

            <span className="opacity-70 ml-2">Kenar Boşluğu:</span>
            <select
              value={marginPreset}
              onChange={(e) => setMarginPreset(e.target.value as MarginPreset)}
              className={`px-2 py-1 rounded border outline-none ${
                isDark
                  ? "bg-[#1e1e1e] border-white/15"
                  : "bg-white border-stone-300"
              }`}
            >
              <option value="narrow">Dar</option>
              <option value="normal">Normal</option>
              <option value="wide">Geniş</option>
            </select>

            <span className="opacity-70 ml-2">Sayfa Rengi:</span>
            <select
              value={paperTone}
              onChange={(e) => setPaperTone(e.target.value as PaperTone)}
              className={`px-2 py-1 rounded border outline-none ${
                isDark
                  ? "bg-[#1e1e1e] border-white/15"
                  : "bg-white border-stone-300"
              }`}
            >
              <option value="white">Klasik Beyaz</option>
              <option value="cream">Krem Okuma</option>
              <option value="night">Koyu Kağıt</option>
            </select>

            <button
              type="button"
              onClick={() => setShowHeaderFooter((v) => !v)}
              className={`ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                showHeaderFooter
                  ? "bg-[#2b579a] text-white"
                  : isDark
                  ? "hover:bg-white/10"
                  : "hover:bg-black/8"
              }`}
            >
              Üst / Alt Bilgi <ChevronDown size={12} />
            </button>
          </>
        )}

        {tab === "gorunum" && (
          <>
            <button
              type="button"
              onClick={() => setPageView("page")}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                pageView === "page"
                  ? "bg-[#2b579a] text-white"
                  : isDark
                  ? "hover:bg-white/10"
                  : "hover:bg-black/8"
              }`}
            >
              Yazdırma Düzeni (A4)
            </button>
            <button
              type="button"
              onClick={() => setPageView("web")}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                pageView === "web"
                  ? "bg-[#2b579a] text-white"
                  : isDark
                  ? "hover:bg-white/10"
                  : "hover:bg-black/8"
              }`}
            >
              Web Düzeni
            </button>
            <button
              type="button"
              onClick={() => setShowRuler((r) => !r)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                showRuler
                  ? "bg-[#2b579a] text-white"
                  : isDark
                  ? "hover:bg-white/10"
                  : "hover:bg-black/8"
              }`}
            >
              <Ruler size={13} />
              Cetvel
            </button>

            <div className="ml-2 flex items-center gap-1.5">
              <span>Yakınlaştırma:</span>
              {[75, 90, 100, 125, 150].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZoom(z)}
                  className={`px-2 py-0.5 rounded cursor-pointer ${
                    zoom === z
                      ? "bg-[#2b579a] text-white"
                      : isDark
                      ? "hover:bg-white/10"
                      : "hover:bg-black/8"
                  }`}
                >
                  %{z}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Find & Replace Bar */}
      {showFindBar && (
        <div
          className={`flex flex-wrap items-center gap-2 px-3 py-1.5 border-b ${
            isDark
              ? "bg-[#252526] border-white/10"
              : "bg-amber-50 border-stone-300"
          }`}
        >
          <input
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            placeholder="Bul..."
            className={`px-2.5 py-1 rounded border outline-none ${
              isDark
                ? "bg-[#1e1e1e] border-white/15"
                : "bg-white border-stone-300"
            }`}
          />
          <button
            type="button"
            onClick={findNext}
            className="px-2.5 py-1 rounded bg-[#2b579a] text-white hover:bg-[#3468b8] cursor-pointer"
          >
            Sonrakini Bul
          </button>
          <input
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
            placeholder="Bununla değiştir..."
            className={`px-2.5 py-1 rounded border outline-none ${
              isDark
                ? "bg-[#1e1e1e] border-white/15"
                : "bg-white border-stone-300"
            }`}
          />
          <button
            type="button"
            onClick={replaceAllText}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
          >
            <Replace size={12} />
            Tümünü Değiştir
          </button>
          <button
            type="button"
            onClick={() => setShowFindBar(false)}
            className="ml-auto p-1 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Save As Bar */}
      {showSaveAs && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!saveFilename.trim()) return;
            doSaveToCloud(saveFolder, saveFilename.trim());
          }}
          className={`flex flex-wrap items-center gap-2 px-3 py-2 border-b ${
            isDark
              ? "bg-[#252526] border-white/10"
              : "bg-blue-50 border-stone-300"
          }`}
        >
          <span className="font-medium">Klasör:</span>
          <select
            value={saveFolder}
            onChange={(e) => setSaveFolder(e.target.value)}
            className={`px-2 py-1 rounded border outline-none ${
              isDark
                ? "bg-[#1e1e1e] border-white/15"
                : "bg-white border-stone-300"
            }`}
          >
            <option value="Belgeler">Belgeler</option>
            <option value="Masaüstü">Masaüstü</option>
            <option value="">Kök Dizin</option>
          </select>
          <span className="font-medium">Dosya adı (.html / .doc / .txt):</span>
          <input
            value={saveFilename}
            onChange={(e) => setSaveFilename(e.target.value)}
            className={`px-2 py-1 rounded border outline-none ${
              isDark
                ? "bg-[#1e1e1e] border-white/15"
                : "bg-white border-stone-300"
            }`}
          />
          <button
            type="submit"
            className="px-3 py-1 rounded bg-[#2b579a] text-white hover:bg-[#3468b8] cursor-pointer"
          >
            Buluta Kaydet
          </button>
          <button
            type="button"
            onClick={() => setShowSaveAs(false)}
            className="px-2 py-1 opacity-75 hover:opacity-100 cursor-pointer"
          >
            İptal
          </button>
        </form>
      )}

      {error && (
        <div className="flex items-center justify-between px-3 py-1.5 bg-rose-500/15 text-rose-400 border-b border-rose-500/30">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)}>
            <X size={13} />
          </button>
        </div>
      )}

      {/* Horizontal Ruler */}
      {showRuler && pageView === "page" && (
        <div
          className={`flex justify-center border-b overflow-hidden select-none ${
            isDark
              ? "bg-[#252526] border-white/10 text-stone-400"
              : "bg-[#e6e4e2] border-stone-300 text-stone-600"
          }`}
        >
          <div
            style={{ width: pageWidthPx, zoom: `${zoom}%` }}
            className="h-5 flex items-end justify-between px-4 text-[9px] font-mono border-x border-stone-500/25"
          >
            {Array.from({ length: 21 }, (_, i) => (
              <span key={i} className="flex flex-col items-center">
                <span>{i}</span>
                <span className="w-px h-1.5 bg-current opacity-50" />
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Word Page Canvas Workspace */}
      <div
        className={`flex-1 overflow-auto os-scroll p-4 sm:p-6 flex justify-center items-start ${
          isDark ? "bg-[#161616]" : "bg-[#dcdad8]"
        }`}
      >
        <div
          style={{
            width: pageWidthPx,
            minHeight: pageView === "page" ? "1040px" : "100%",
            padding: `${MARGIN_PX[marginPreset]}px`,
            zoom: `${zoom}%`,
          }}
          className={`rounded-xs shadow-[0_8px_30px_rgba(0,0,0,0.28)] border transition-colors ${
            paperStyles[paperTone]
          } ${
            paperTone === "night" ? "border-white/10" : "border-stone-300"
          } flex flex-col`}
        >
          {showHeaderFooter && (
            <input
              value={headerText}
              onChange={(e) => setHeaderText(e.target.value)}
              placeholder="Üst Bilgi (Belge başlığı / ders adı...)"
              className="w-full text-[10pt] opacity-65 border-b border-dashed border-stone-400/50 pb-1.5 mb-4 bg-transparent outline-none"
            />
          )}

          {/* Rich Text Editable Document Surface */}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={() => {
              setDirty(true);
              updateStats();
            }}
            onMouseUp={syncFormatState}
            onKeyUp={syncFormatState}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                handleSave();
              } else if (
                (e.ctrlKey || e.metaKey) &&
                e.key.toLowerCase() === "f"
              ) {
                e.preventDefault();
                setShowFindBar(true);
              }
            }}
            style={{ lineHeight }}
            className="flex-1 outline-none text-[11pt] [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:my-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:my-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:my-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:border-[#2b579a] [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:opacity-85 [&_pre]:bg-slate-800/15 [&_pre]:p-2.5 [&_pre]:rounded [&_pre]:font-mono"
          />

          {showHeaderFooter && (
            <input
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
              placeholder="Alt Bilgi (Sayfa notu / yazar...)"
              className="w-full text-[10pt] opacity-65 border-t border-dashed border-stone-400/50 pt-1.5 mt-6 bg-transparent outline-none"
            />
          )}
        </div>
      </div>

      {/* Word Status Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-1 border-t text-[11px] ${
          isDark
            ? "bg-[#252526] border-white/10 text-stone-300"
            : "bg-[#2b579a] text-white border-[#1f4277]"
        }`}
      >
        <div className="flex items-center gap-3">
          <span>{status}</span>
          <span className="opacity-80">
            Sayfa ~{stats.pages} • {stats.words} sözcük • {stats.chars} karakter
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(50, z - 10))}
            className="p-0.5 rounded hover:bg-white/15 cursor-pointer"
            title="Uzaklaştır"
          >
            <ZoomOut size={13} />
          </button>
          <input
            type="range"
            min={50}
            max={150}
            step={5}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-20 accent-[#E95420]"
          />
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(150, z + 10))}
            className="p-0.5 rounded hover:bg-white/15 cursor-pointer"
            title="Yakınlaştır"
          >
            <ZoomIn size={13} />
          </button>
          <span className="font-mono w-10 text-right">%{zoom}</span>
        </div>
      </div>

      {/* Table Insert Modal */}
      {showTableModal && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 backdrop-blur-xs">
          <div
            className={`w-72 rounded-2xl border p-4 shadow-2xl space-y-3 ${
              isDark
                ? "bg-[#252526] border-white/15 text-stone-100"
                : "bg-white border-stone-300 text-stone-900"
            }`}
          >
            <div className="font-semibold text-sm">Tablo Ekle</div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span>Satır</span>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={tableRows}
                  onChange={(e) => setTableRows(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded border outline-none ${
                    isDark
                      ? "bg-[#1e1e1e] border-white/15"
                      : "bg-white border-stone-300"
                  }`}
                />
              </label>
              <label className="space-y-1">
                <span>Sütun</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={tableCols}
                  onChange={(e) => setTableCols(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded border outline-none ${
                    isDark
                      ? "bg-[#1e1e1e] border-white/15"
                      : "bg-white border-stone-300"
                  }`}
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowTableModal(false)}
                className="px-3 py-1.5 rounded-lg opacity-75 hover:opacity-100 cursor-pointer"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={insertTable}
                className="px-3 py-1.5 rounded-lg bg-[#2b579a] text-white hover:bg-[#3468b8] cursor-pointer"
              >
                Ekle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Link Insert Modal */}
      {showLinkModal && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 backdrop-blur-xs">
          <div
            className={`w-80 rounded-2xl border p-4 shadow-2xl space-y-3 ${
              isDark
                ? "bg-[#252526] border-white/15 text-stone-100"
                : "bg-white border-stone-300 text-stone-900"
            }`}
          >
            <div className="font-semibold text-sm">Köprü / Bağlantı Ekle</div>
            <label className="block space-y-1">
              <span>Görünen Metin (isteğe bağlı)</span>
              <input
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="Bağlantı metni"
                className={`w-full px-2.5 py-1.5 rounded border outline-none ${
                  isDark
                    ? "bg-[#1e1e1e] border-white/15"
                    : "bg-white border-stone-300"
                }`}
              />
            </label>
            <label className="block space-y-1">
              <span>Hedef URL</span>
              <input
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className={`w-full px-2.5 py-1.5 rounded border outline-none ${
                  isDark
                    ? "bg-[#1e1e1e] border-white/15"
                    : "bg-white border-stone-300"
                }`}
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="px-3 py-1.5 rounded-lg opacity-75 hover:opacity-100 cursor-pointer"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={insertLink}
                className="px-3 py-1.5 rounded-lg bg-[#2b579a] text-white hover:bg-[#3468b8] cursor-pointer"
              >
                Ekle
              </button>
            </div>
          </div>
        </div>
      )}

      {showPicker === "doc" && (
        <RemoteFilePicker
          desktopCode={desktopCode}
          theme={theme}
          initialFolder="Belgeler"
          acceptExtensions={[".html", ".htm", ".doc", ".txt", ".md", ".log", ".csv"]}
          title="Kelime İşlemci — Buluttan Belge Aç"
          onSelect={(entry) => handleOpenRemoteDoc(entry.path)}
          onClose={() => setShowPicker(null)}
        />
      )}

      {showPicker === "img" && (
        <RemoteFilePicker
          desktopCode={desktopCode}
          theme={theme}
          initialFolder="Resimler"
          acceptExtensions={[".png", ".jpg", ".jpeg", ".webp", ".gif"]}
          title="Kelime İşlemci — Buluttan Resim Ekle"
          onSelect={(entry) => handleInsertRemoteImage(entry.path)}
          onClose={() => setShowPicker(null)}
        />
      )}
    </div>
  );
}
