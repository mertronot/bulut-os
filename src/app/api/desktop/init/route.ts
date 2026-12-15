import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { ensureDesktopInitialized } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { code?: string };
    const result = await ensureDesktopInitialized(body.code ?? "");
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
