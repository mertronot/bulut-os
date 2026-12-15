import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { readFileFromDesktop } from "@/lib/storage";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code") ?? "";
    const filePath = searchParams.get("path") ?? "";
    const inline = searchParams.get("inline") === "1";

    const { buffer, contentType, filename } = await readFileFromDesktop(
      code,
      filePath
    );

    const asciiFallback = filename.replace(/[^\x20-\x7E]/g, "_");
    const dispositionType = inline ? "inline" : "attachment";
    const disposition = `${dispositionType}; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": disposition,
        "Content-Length": String(buffer.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
