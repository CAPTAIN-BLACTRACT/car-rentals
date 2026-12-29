import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { isAdminAuthEnabled, requireAdminAuth } from "@/lib/auth";
import { getDashboardStats } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authError = requireAdminAuth(request);
  if (authError) return authError;

  try {
    const stats = await getDashboardStats();
    return NextResponse.json({
      data: stats,
      authProtected: isAdminAuthEnabled(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
