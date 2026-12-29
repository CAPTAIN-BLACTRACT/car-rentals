import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireAdminAuth } from "@/lib/auth";
import { createCar, listCars } from "@/lib/store";
import { CAR_CATEGORIES, type CarCategory } from "@/lib/types";
import { createCarSchema, isValidIsoDate } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryParam = searchParams.get("category");
    const search = searchParams.get("search") ?? undefined;
    const availableOnly = searchParams.get("available") === "true";
    const startDate = searchParams.get("startDate") ?? undefined;
    const endDate = searchParams.get("endDate") ?? undefined;

    const category =
      categoryParam && CAR_CATEGORIES.includes(categoryParam as CarCategory)
        ? (categoryParam as CarCategory)
        : undefined;

    const cars = await listCars({
      category,
      search,
      availableOnly,
      startDate: startDate && isValidIsoDate(startDate) ? startDate : undefined,
      endDate: endDate && isValidIsoDate(endDate) ? endDate : undefined,
    });

    return NextResponse.json({ data: cars, count: cars.length });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  const authError = requireAdminAuth(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const parsed = createCarSchema.parse(body);
    const car = await createCar(parsed);
    return NextResponse.json({ data: car }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
