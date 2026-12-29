import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireAdminAuth } from "@/lib/auth";
import { deleteCar, getCarById, updateCar } from "@/lib/store";
import { updateCarSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const car = await getCarById(id);
    if (!car) {
      return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
    }
    return NextResponse.json({ data: car });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const authError = requireAdminAuth(request);
  if (authError) return authError;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateCarSchema.parse(body);
    const car = await updateCar(id, parsed);
    return NextResponse.json({ data: car });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const authError = requireAdminAuth(request);
  if (authError) return authError;

  try {
    const { id } = await context.params;
    await deleteCar(id);
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
