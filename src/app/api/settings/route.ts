import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { getSettings, saveSettings } from "@/lib/storage";
import { OsSettings } from "@/lib/os-types";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code") ?? "";
    const settings = await getSettings(code);
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      code?: string;
      settings?: Partial<OsSettings>;
    };
    const settings = await saveSettings(body.code ?? "", body.settings ?? {});
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}
