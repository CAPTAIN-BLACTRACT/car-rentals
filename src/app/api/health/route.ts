import { NextResponse } from "next/server";
import { getStorageMode } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    storage: getStorageMode(),
    timestamp: new Date().toISOString(),
    runtime: "serverless",
  });
}
