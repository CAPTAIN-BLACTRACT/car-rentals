import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireAdminAuth } from "@/lib/auth";
import { createBooking, listBookings } from "@/lib/store";
import { BOOKING_STATUSES, type BookingStatus } from "@/lib/types";
import { createBookingSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authError = requireAdminAuth(request);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");
    const carId = searchParams.get("carId") ?? undefined;

    const status =
      statusParam && BOOKING_STATUSES.includes(statusParam as BookingStatus)
        ? (statusParam as BookingStatus)
        : undefined;

    const bookings = await listBookings({ status, carId });
    return NextResponse.json({ data: bookings, count: bookings.length });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createBookingSchema.parse(body);
    const booking = await createBooking(parsed);
    return NextResponse.json({ data: booking }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
