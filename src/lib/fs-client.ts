"use client";

import {
  formatBytes,
  FsEntry,
  FsListResponse,
  MAX_DESKTOP_QUOTA,
  MAX_FILE_SIZE,
  OsSettings,
} from "./os-types";

const FS_EVENT = "bulutos:fs-changed";

export function emitFsChanged(folderPath?: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(FS_EVENT, { detail: { folderPath: folderPath ?? "" } })
    );
  }
}

export function onFsChanged(handler: (folderPath: string) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (e: Event) => {
    const ce = e as CustomEvent<{ folderPath?: string }>;
    handler(ce.detail?.folderPath ?? "");
  };
  window.addEventListener(FS_EVENT, listener);
  return () => window.removeEventListener(FS_EVENT, listener);
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
  } & T;
  if (!res.ok) {
    throw new Error(data.error || `Sunucu hatası (${res.status})`);
  }
  return data;
}

export async function initDesktop(code: string): Promise<{
  code: string;
  isNew: boolean;
  settings: OsSettings;
  usedBytes: number;
  maxBytes: number;
}> {
  const res = await fetch("/api/desktop/init", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  return parseJsonOrThrow(res);
}

export async function listFs(
  code: string,
  folderPath = ""
): Promise<FsListResponse> {
  const params = new URLSearchParams({ code, path: folderPath });
  const res = await fetch(`/api/fs/list?${params.toString()}`, {
    cache: "no-store",
  });
  return parseJsonOrThrow(res);
}

export function validateBeforeUpload(
  sizeBytes: number,
  filename: string,
  currentUsedBytes: number,
  existingSameFileSize = 0
): string | null {
  if (sizeBytes > MAX_FILE_SIZE) {
    return `"${filename}" dosyası ${formatBytes(sizeBytes)} boyutunda. Dosya başına en fazla 3 MB yüklenebilir; yükleme başlatılmadı.`;
  }
  const projected = currentUsedBytes - existingSameFileSize + sizeBytes;
  if (projected > MAX_DESKTOP_QUOTA) {
    return `Masaüstü kotası (20 MB) aşılıyor! Mevcut kullanım: ${formatBytes(currentUsedBytes)}, eklenecek dosya: ${formatBytes(sizeBytes)}. Yükleme başlatılmadı.`;
  }
  return null;
}

export async function uploadFileToFs(
  code: string,
  folderPath: string,
  file: Blob,
  filename: string,
  knownUsedBytes?: number
): Promise<{ entry: FsEntry; usedBytes: number; maxBytes: number }> {
  // Check per-file 3 MB limit BEFORE starting any network request
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(
      `"${filename}" dosyası ${formatBytes(file.size)} boyutunda. Dosya başına en fazla 3 MB yüklenebilir; yükleme başlatılmadı.`
    );
  }

  let usedBytes = knownUsedBytes;
  let existingSize = 0;
  if (usedBytes === undefined) {
    const listing = await listFs(code, folderPath);
    usedBytes = listing.usedBytes;
    const match = listing.entries.find(
      (e) => e.type === "file" && e.name === filename
    );
    existingSize = match?.size ?? 0;
  }

  const errMsg = validateBeforeUpload(
    file.size,
    filename,
    usedBytes,
    existingSize
  );
  if (errMsg) {
    throw new Error(errMsg);
  }

  const form = new FormData();
  form.append("code", code);
  form.append("path", folderPath);
  form.append("filename", filename);
  form.append("file", file, filename);

  const res = await fetch("/api/fs/upload", {
    method: "POST",
    body: form,
  });
  const result = await parseJsonOrThrow<{
    entry: FsEntry;
    usedBytes: number;
    maxBytes: number;
  }>(res);
  emitFsChanged(folderPath);
  return result;
}

export async function saveTextToFs(
  code: string,
  folderPath: string,
  filename: string,
  content: string
) {
  const blob = new Blob([content], { type: "text/plain; charset=utf-8" });
  return uploadFileToFs(code, folderPath, blob, filename);
}

export function getDownloadUrl(
  code: string,
  filePath: string,
  inline = false
): string {
  const params = new URLSearchParams({ code, path: filePath });
  if (inline) params.set("inline", "1");
  return `/api/fs/download?${params.toString()}`;
}

export async function readTextFromFs(
  code: string,
  filePath: string
): Promise<string> {
  const res = await fetch(getDownloadUrl(code, filePath, true), {
    cache: "no-store",
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "Dosya okunamadı.");
  }
  return res.text();
}

export async function readBufferFromFs(
  code: string,
  filePath: string
): Promise<ArrayBuffer> {
  const res = await fetch(getDownloadUrl(code, filePath, true), {
    cache: "no-store",
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "Dosya indirilemedi.");
  }
  return res.arrayBuffer();
}

export async function createFolderInFs(
  code: string,
  parentPath: string,
  name: string
): Promise<FsEntry> {
  const res = await fetch("/api/fs/mkdir", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, parentPath, name }),
  });
  const data = await parseJsonOrThrow<{ entry: FsEntry }>(res);
  emitFsChanged(parentPath);
  return data.entry;
}

export async function renameEntryInFs(
  code: string,
  targetPath: string,
  newName: string,
  isFolder: boolean
): Promise<FsEntry> {
  const res = await fetch("/api/fs/rename", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, path: targetPath, newName, isFolder }),
  });
  const data = await parseJsonOrThrow<{ entry: FsEntry }>(res);
  const parent = targetPath.includes("/")
    ? targetPath.slice(0, targetPath.lastIndexOf("/"))
    : "";
  emitFsChanged(parent);
  return data.entry;
}

export async function deleteEntryInFs(
  code: string,
  targetPath: string,
  isFolder: boolean
): Promise<void> {
  const res = await fetch("/api/fs/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, path: targetPath, isFolder }),
  });
  await parseJsonOrThrow(res);
  const parent = targetPath.includes("/")
    ? targetPath.slice(0, targetPath.lastIndexOf("/"))
    : "";
  emitFsChanged(parent);
}

export async function updateRemoteSettings(
  code: string,
  settings: Partial<OsSettings>
): Promise<OsSettings> {
  const res = await fetch("/api/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, settings }),
  });
  const data = await parseJsonOrThrow<{ settings: OsSettings }>(res);
  return data.settings;
}
