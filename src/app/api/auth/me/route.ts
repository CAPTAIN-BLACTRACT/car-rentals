import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { findUserById, toPublicUser } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ user: null });
  }

  const user = await findUserById(session.sub);
  if (!user) {
    // Session token is still valid across stateless serverless cold starts;
    // return the signed token claims so /me stays consistent.
    return NextResponse.json({
      user: {
        id: session.sub,
        name: session.name,
        email: session.email,
        role: session.role,
      },
    });
  }

  return NextResponse.json({ user: toPublicUser(user) });
}
