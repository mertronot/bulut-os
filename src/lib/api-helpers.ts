import { NextResponse } from "next/server";
import { StorageError } from "./storage";

export function handleApiError(err: unknown) {
  if (err instanceof StorageError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error("[WebOS API Error]", err);
  return NextResponse.json(
    {
      error:
        err instanceof Error
          ? err.message
          : "Sunucu tarafında beklenmeyen bir hata oluştu.",
    },
    { status: 500 }
  );
}
