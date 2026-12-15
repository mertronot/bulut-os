import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { renameEntryInDesktop } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      code?: string;
      path?: string;
      newName?: string;
      isFolder?: boolean;
    };
    const entry = await renameEntryInDesktop(
      body.code ?? "",
      body.path ?? "",
      body.newName ?? "",
      Boolean(body.isFolder)
    );
    return NextResponse.json({ ok: true, entry });
  } catch (err) {
    return handleApiError(err);
  }
}
