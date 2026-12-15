import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";
import { listDirectory } from "@/lib/storage";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code") ?? "";
    const path = searchParams.get("path") ?? "";
    const result = await listDirectory(code, path);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
