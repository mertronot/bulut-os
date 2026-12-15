import fs from "node:fs/promises";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import {
  DEFAULT_SETTINGS,
  DESKTOP_CODE_REGEX,
  FsEntry,
  FsListResponse,
  MAX_DESKTOP_QUOTA,
  MAX_FILE_SIZE,
  OsSettings,
  ThemeMode,
  WallpaperId,
} from "./os-types";

const LOCAL_STORE_ROOT = path.join(process.cwd(), ".local-blob");
const FOLDER_MARKER = ".klasor";
const SETTINGS_FILE = ".ayarlar.json";

const VALID_WALLPAPERS: WallpaperId[] = [
  "cosmic",
  "aurora",
  "sunrise",
  "ocean",
  "minimal",
];
const VALID_THEMES: ThemeMode[] = ["dark", "light"];

export class StorageError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function isVercelBlobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function validateCode(rawCode: string | null | undefined): string {
  const code = (rawCode ?? "").trim();
  if (!DESKTOP_CODE_REGEX.test(code)) {
    throw new StorageError(
      "Geçersiz masaüstü kodu. Kod 3 ile 20 karakter arasında yalnızca harf ve rakamlardan oluşmalıdır.",
      400
    );
  }
  return code;
}

export function sanitizeRelPath(rawPath: string | null | undefined): string {
  const cleaned = (rawPath ?? "")
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .trim();
  if (!cleaned) return "";
  const parts = cleaned.split("/").filter(Boolean);
  for (const part of parts) {
    if (
      part === "." ||
      part === ".." ||
      part.includes("\0") ||
      part === FOLDER_MARKER ||
      part === SETTINGS_FILE
    ) {
      throw new StorageError("Geçersiz dosya veya klasör yolu.", 400);
    }
  }
  return parts.join("/");
}

export function sanitizeEntryName(rawName: string | null | undefined): string {
  const name = (rawName ?? "").trim();
  if (
    !name ||
    name === "." ||
    name === ".." ||
    name.includes("/") ||
    name.includes("\\") ||
    name.includes("\0") ||
    name === FOLDER_MARKER ||
    name === SETTINGS_FILE
  ) {
    throw new StorageError(
      "Geçersiz ad. Boş olamaz ve '/' veya '\\' içeremez.",
      400
    );
  }
  return name;
}

export function guessContentType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case ".txt":
    case ".md":
    case ".log":
    case ".csv":
      return "text/plain; charset=utf-8";
    case ".html":
    case ".htm":
      return "text/html; charset=utf-8";
    case ".doc":
      return "application/msword; charset=utf-8";
    case ".json":
      return "application/json; charset=utf-8";
    case ".pdf":
      return "application/pdf";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}

interface StoredObjectMeta {
  pathname: string; // e.g. "ahmet42/Belgeler/Merhaba.txt"
  size: number;
  updatedAt: string;
}

function getLocalFilePath(blobPathname: string): string {
  const resolved = path.resolve(LOCAL_STORE_ROOT, blobPathname);
  const rootResolved = path.resolve(LOCAL_STORE_ROOT);
  if (!resolved.startsWith(rootResolved + path.sep)) {
    throw new StorageError("Geçersiz depolama yolu.", 400);
  }
  return resolved;
}

async function listAllObjects(prefix: string): Promise<StoredObjectMeta[]> {
  if (isVercelBlobEnabled()) {
    const results: StoredObjectMeta[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, cursor, limit: 1000 });
      for (const blob of page.blobs) {
        results.push({
          pathname: blob.pathname,
          size: blob.size,
          updatedAt:
            blob.uploadedAt instanceof Date
              ? blob.uploadedAt.toISOString()
              : new Date(blob.uploadedAt).toISOString(),
        });
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return results;
  }

  // Local disk fallback
  const baseDir = path.resolve(LOCAL_STORE_ROOT);
  const results: StoredObjectMeta[] = [];

  async function walk(dir: string) {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile()) {
        const stat = await fs.stat(fullPath);
        const rel = path.relative(baseDir, fullPath).replace(/\\/g, "/");
        if (rel.startsWith(prefix)) {
          results.push({
            pathname: rel,
            size: stat.size,
            updatedAt: stat.mtime.toISOString(),
          });
        }
      }
    }
  }

  const prefixParts = prefix.split("/").filter(Boolean);
  const startDir =
    prefixParts.length > 0
      ? path.join(baseDir, prefixParts[0])
      : baseDir;
  await walk(startDir);
  return results;
}

async function putObject(
  blobPathname: string,
  body: Buffer | string,
  contentType: string
): Promise<void> {
  const buf = typeof body === "string" ? Buffer.from(body, "utf8") : body;
  if (isVercelBlobEnabled()) {
    await put(blobPathname, buf, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType,
    });
    return;
  }

  const target = getLocalFilePath(blobPathname);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buf);
}

async function readObject(
  blobPathname: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  if (isVercelBlobEnabled()) {
    try {
      const res = await get(blobPathname, {
        access: "public",
        useCache: false,
      });
      if (!res || res.statusCode !== 200 || !res.stream) {
        return null;
      }
      const arrayBuf = await new Response(res.stream).arrayBuffer();
      return {
        buffer: Buffer.from(arrayBuf),
        contentType:
          res.blob.contentType || guessContentType(blobPathname),
      };
    } catch {
      return null;
    }
  }

  const target = getLocalFilePath(blobPathname);
  try {
    const buffer = await fs.readFile(target);
    return {
      buffer,
      contentType: guessContentType(blobPathname),
    };
  } catch {
    return null;
  }
}

async function deleteObjects(pathnames: string[]): Promise<void> {
  if (pathnames.length === 0) return;
  if (isVercelBlobEnabled()) {
    await del(pathnames);
    return;
  }

  for (const p of pathnames) {
    const target = getLocalFilePath(p);
    await fs.rm(target, { force: true });
    // Clean up empty parent directories up to LOCAL_STORE_ROOT
    let dir = path.dirname(target);
    const rootResolved = path.resolve(LOCAL_STORE_ROOT);
    while (dir.startsWith(rootResolved + path.sep)) {
      try {
        const items = await fs.readdir(dir);
        if (items.length === 0) {
          await fs.rmdir(dir);
          dir = path.dirname(dir);
        } else {
          break;
        }
      } catch {
        break;
      }
    }
  }
}

function calculateUsedBytes(objects: StoredObjectMeta[]): number {
  return objects.reduce((acc, obj) => {
    const filename = obj.pathname.split("/").pop();
    if (filename === FOLDER_MARKER || filename === SETTINGS_FILE) {
      return acc;
    }
    return acc + obj.size;
  }, 0);
}

const WELCOME_TEXT = `BulutOS Web İşletim Sistemine Hoş Geldiniz!

Bu dosya, masaüstü kodunuz ilk kez oluşturulduğunda bulut depolamada otomatik olarak yaratıldı.
Aynı masaüstü kodunu başka bir tarayıcıda veya cihazda girerek:
- Belgeler, Masaüstü ve Resimler klasörlerinize erişebilir,
- Not Defteri, Fotoğraf Editörü, PDF Birleştir/Böl ve Terminal ile dosyalarınızı düzenleyebilir,
- Duvar kağıdı ve tema ayarlarınızı her yerden koruyabilirsiniz.

Sınırlar:
- Dosya başına en fazla 3 MB
- Masaüstü başına toplam en fazla 20 MB

İyi çalışmalar!
`;

export async function getSettings(rawCode: string): Promise<OsSettings> {
  const code = validateCode(rawCode);
  const raw = await readObject(`${code}/${SETTINGS_FILE}`);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const parsed = JSON.parse(raw.buffer.toString("utf8")) as Partial<OsSettings>;
    return {
      wallpaper: VALID_WALLPAPERS.includes(parsed.wallpaper as WallpaperId)
        ? (parsed.wallpaper as WallpaperId)
        : DEFAULT_SETTINGS.wallpaper,
      theme: VALID_THEMES.includes(parsed.theme as ThemeMode)
        ? (parsed.theme as ThemeMode)
        : DEFAULT_SETTINGS.theme,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(
  rawCode: string,
  partial: Partial<OsSettings>
): Promise<OsSettings> {
  const code = validateCode(rawCode);
  const current = await getSettings(code);
  const next: OsSettings = {
    wallpaper:
      partial.wallpaper && VALID_WALLPAPERS.includes(partial.wallpaper)
        ? partial.wallpaper
        : current.wallpaper,
    theme:
      partial.theme && VALID_THEMES.includes(partial.theme)
        ? partial.theme
        : current.theme,
  };
  await putObject(
    `${code}/${SETTINGS_FILE}`,
    JSON.stringify(next, null, 2),
    "application/json; charset=utf-8"
  );
  return next;
}

export async function ensureDesktopInitialized(rawCode: string): Promise<{
  code: string;
  isNew: boolean;
  settings: OsSettings;
  usedBytes: number;
  maxBytes: number;
}> {
  const code = validateCode(rawCode);
  const existing = await listAllObjects(`${code}/`);

  if (existing.length === 0) {
    await Promise.all([
      putObject(`${code}/Masaüstü/${FOLDER_MARKER}`, "", "text/plain"),
      putObject(`${code}/Belgeler/${FOLDER_MARKER}`, "", "text/plain"),
      putObject(`${code}/Resimler/${FOLDER_MARKER}`, "", "text/plain"),
      putObject(
        `${code}/Belgeler/Merhaba.txt`,
        WELCOME_TEXT,
        "text/plain; charset=utf-8"
      ),
      putObject(
        `${code}/${SETTINGS_FILE}`,
        JSON.stringify(DEFAULT_SETTINGS, null, 2),
        "application/json; charset=utf-8"
      ),
    ]);
    const refreshed = await listAllObjects(`${code}/`);
    return {
      code,
      isNew: true,
      settings: { ...DEFAULT_SETTINGS },
      usedBytes: calculateUsedBytes(refreshed),
      maxBytes: MAX_DESKTOP_QUOTA,
    };
  }

  const settings = await getSettings(code);
  return {
    code,
    isNew: false,
    settings,
    usedBytes: calculateUsedBytes(existing),
    maxBytes: MAX_DESKTOP_QUOTA,
  };
}

export async function listDirectory(
  rawCode: string,
  rawDir: string
): Promise<FsListResponse> {
  const code = validateCode(rawCode);
  const dir = sanitizeRelPath(rawDir);
  const allObjects = await listAllObjects(`${code}/`);
  const usedBytes = calculateUsedBytes(allObjects);

  const dirPrefix = dir ? `${code}/${dir}/` : `${code}/`;
  const folders = new Map<string, FsEntry>();
  const files: FsEntry[] = [];

  for (const obj of allObjects) {
    if (!obj.pathname.startsWith(dirPrefix)) continue;
    const remainder = obj.pathname.slice(dirPrefix.length);
    if (!remainder) continue;

    const slashIndex = remainder.indexOf("/");
    if (slashIndex === -1) {
      if (remainder === FOLDER_MARKER || remainder === SETTINGS_FILE) {
        continue;
      }
      files.push({
        name: remainder,
        path: dir ? `${dir}/${remainder}` : remainder,
        type: "file",
        size: obj.size,
        updatedAt: obj.updatedAt,
      });
    } else {
      const folderName = remainder.slice(0, slashIndex);
      if (!folderName || folderName === FOLDER_MARKER || folderName === SETTINGS_FILE) {
        continue;
      }
      const folderPath = dir ? `${dir}/${folderName}` : folderName;
      const existingFolder = folders.get(folderName);
      if (!existingFolder) {
        folders.set(folderName, {
          name: folderName,
          path: folderPath,
          type: "folder",
          size: 0,
          updatedAt: obj.updatedAt,
        });
      } else if (obj.updatedAt > existingFolder.updatedAt) {
        existingFolder.updatedAt = obj.updatedAt;
      }
    }
  }

  const sortedFolders = Array.from(folders.values()).sort((a, b) =>
    a.name.localeCompare(b.name, "tr")
  );
  const sortedFiles = files.sort((a, b) => a.name.localeCompare(b.name, "tr"));

  return {
    path: dir,
    entries: [...sortedFolders, ...sortedFiles],
    usedBytes,
    maxBytes: MAX_DESKTOP_QUOTA,
  };
}

export async function uploadFileToDesktop(
  rawCode: string,
  rawFolderPath: string,
  rawFilename: string,
  buffer: Buffer,
  contentType?: string
): Promise<{
  entry: FsEntry;
  usedBytes: number;
  maxBytes: number;
}> {
  const code = validateCode(rawCode);
  const folder = sanitizeRelPath(rawFolderPath);
  const filename = sanitizeEntryName(rawFilename);

  if (buffer.length > MAX_FILE_SIZE) {
    throw new StorageError(
      `Dosya boyutu sınırı aşıldı: "${filename}" (${(buffer.length / (1024 * 1024)).toFixed(2)} MB). Dosya başına en fazla 3 MB yüklenebilir.`,
      413
    );
  }

  const allObjects = await listAllObjects(`${code}/`);
  const relFilePath = folder ? `${folder}/${filename}` : filename;
  const targetPathname = `${code}/${relFilePath}`;

  const existingSame = allObjects.find((o) => o.pathname === targetPathname);
  const currentUsed = calculateUsedBytes(allObjects);
  const projectedUsed =
    currentUsed - (existingSame ? existingSame.size : 0) + buffer.length;

  if (projectedUsed > MAX_DESKTOP_QUOTA) {
    throw new StorageError(
      `Masaüstü depolama kotası aşılıyor. Kullanılan: ${(currentUsed / (1024 * 1024)).toFixed(2)} MB / 20 MB.`,
      413
    );
  }

  const resolvedType =
    contentType && contentType !== "application/octet-stream"
      ? contentType
      : guessContentType(filename);

  await putObject(targetPathname, buffer, resolvedType);

  return {
    entry: {
      name: filename,
      path: relFilePath,
      type: "file",
      size: buffer.length,
      updatedAt: new Date().toISOString(),
    },
    usedBytes: projectedUsed,
    maxBytes: MAX_DESKTOP_QUOTA,
  };
}

export async function readFileFromDesktop(
  rawCode: string,
  rawFilePath: string
): Promise<{
  buffer: Buffer;
  contentType: string;
  filename: string;
}> {
  const code = validateCode(rawCode);
  const relPath = sanitizeRelPath(rawFilePath);
  if (!relPath) {
    throw new StorageError("Dosya yolu belirtilmelidir.", 400);
  }
  const obj = await readObject(`${code}/${relPath}`);
  if (!obj) {
    throw new StorageError("Dosya bulunamadı.", 404);
  }
  const filename = relPath.split("/").pop() || "dosya";
  return {
    buffer: obj.buffer,
    contentType: obj.contentType || guessContentType(filename),
    filename,
  };
}

export async function createFolderInDesktop(
  rawCode: string,
  rawParentPath: string,
  rawFolderName: string
): Promise<FsEntry> {
  const code = validateCode(rawCode);
  const parent = sanitizeRelPath(rawParentPath);
  const name = sanitizeEntryName(rawFolderName);
  const folderPath = parent ? `${parent}/${name}` : name;

  await putObject(`${code}/${folderPath}/${FOLDER_MARKER}`, "", "text/plain");
  return {
    name,
    path: folderPath,
    type: "folder",
    size: 0,
    updatedAt: new Date().toISOString(),
  };
}

export async function renameEntryInDesktop(
  rawCode: string,
  rawTargetPath: string,
  rawNewName: string,
  isFolder: boolean
): Promise<FsEntry> {
  const code = validateCode(rawCode);
  const targetPath = sanitizeRelPath(rawTargetPath);
  if (!targetPath) {
    throw new StorageError("Yeniden adlandırılacak öğe belirtilmedi.", 400);
  }
  const newName = sanitizeEntryName(rawNewName);

  const parts = targetPath.split("/");
  const oldName = parts.pop()!;
  if (oldName === newName) {
    return {
      name: newName,
      path: targetPath,
      type: isFolder ? "folder" : "file",
      size: 0,
      updatedAt: new Date().toISOString(),
    };
  }
  const parent = parts.join("/");
  const newRelPath = parent ? `${parent}/${newName}` : newName;

  if (!isFolder) {
    const existingDest = await readObject(`${code}/${newRelPath}`);
    if (existingDest) {
      throw new StorageError(
        `"${newName}" adında bir dosya zaten var.`,
        409
      );
    }
    const source = await readObject(`${code}/${targetPath}`);
    if (!source) {
      throw new StorageError("Kaynak dosya bulunamadı.", 404);
    }
    await putObject(
      `${code}/${newRelPath}`,
      source.buffer,
      guessContentType(newName)
    );
    await deleteObjects([`${code}/${targetPath}`]);
    return {
      name: newName,
      path: newRelPath,
      type: "file",
      size: source.buffer.length,
      updatedAt: new Date().toISOString(),
    };
  }

  // Folder rename: move all objects with prefix `${code}/${targetPath}/`
  const oldPrefix = `${code}/${targetPath}/`;
  const newPrefix = `${code}/${newRelPath}/`;
  const existingDestObjects = await listAllObjects(newPrefix);
  if (existingDestObjects.length > 0) {
    throw new StorageError(
      `"${newName}" adında bir klasör zaten var.`,
      409
    );
  }

  const objectsToMove = await listAllObjects(oldPrefix);
  if (objectsToMove.length === 0) {
    throw new StorageError("Kaynak klasör bulunamadı.", 404);
  }

  for (const obj of objectsToMove) {
    const suffix = obj.pathname.slice(oldPrefix.length);
    const data = await readObject(obj.pathname);
    if (data) {
      await putObject(`${newPrefix}${suffix}`, data.buffer, data.contentType);
    }
  }
  await deleteObjects(objectsToMove.map((o) => o.pathname));

  return {
    name: newName,
    path: newRelPath,
    type: "folder",
    size: 0,
    updatedAt: new Date().toISOString(),
  };
}

export async function deleteEntryInDesktop(
  rawCode: string,
  rawTargetPath: string,
  isFolder: boolean
): Promise<void> {
  const code = validateCode(rawCode);
  const targetPath = sanitizeRelPath(rawTargetPath);
  if (!targetPath) {
    throw new StorageError("Silinecek öğe belirtilmedi.", 400);
  }

  if (!isFolder) {
    await deleteObjects([`${code}/${targetPath}`]);
    return;
  }

  const prefix = `${code}/${targetPath}/`;
  const objs = await listAllObjects(prefix);
  await deleteObjects(objs.map((o) => o.pathname));
}
