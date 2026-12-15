import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { createFolderInDesktop } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      code?: string;
      parentPath?: string;
      name?: string;
    };
    const entry = await createFolderInDesktop(
      body.code ?? "",
      body.parentPath ?? "",
      body.name ?? ""
    );
    return NextResponse.json({ ok: true, entry });
  } catch (err) {
    return handleApiError(err);
  }
}
