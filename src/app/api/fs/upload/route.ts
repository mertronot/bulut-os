import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { StorageError, uploadFileToDesktop } from "@/lib/storage";
import { MAX_FILE_SIZE } from "@/lib/os-types";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const code = String(formData.get("code") ?? "");
    const folderPath = String(formData.get("path") ?? "");
    const file = formData.get("file");
    const customFilename = formData.get("filename");

    if (!(file instanceof File)) {
      throw new StorageError("Yüklenecek dosya bulunamadı.", 400);
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new StorageError(
        `Dosya boyutu sınırı aşıldı (${(file.size / (1024 * 1024)).toFixed(2)} MB). Dosya başına en fazla 3 MB yüklenebilir.`,
        413
      );
    }

    const filename =
      typeof customFilename === "string" && customFilename.trim()
        ? customFilename.trim()
        : file.name;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await uploadFileToDesktop(
      code,
      folderPath,
      filename,
      buffer,
      file.type
    );
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
