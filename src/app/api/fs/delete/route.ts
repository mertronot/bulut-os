import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { deleteEntryInDesktop } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      code?: string;
      path?: string;
      isFolder?: boolean;
    };
    await deleteEntryInDesktop(
      body.code ?? "",
      body.path ?? "",
      Boolean(body.isFolder)
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
