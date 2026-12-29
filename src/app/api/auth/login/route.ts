import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import {
  attachSessionCookie,
  hashPasswordSync,
  verifyPassword,
} from "@/lib/auth";
import { findUserByEmail, toPublicUser } from "@/lib/store";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const DUMMY_PASSWORD_HASH = hashPasswordSync("invalid-login-timing-guard");

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.parse(body);

    const user = await findUserByEmail(parsed.email);
    const passwordOk = await verifyPassword(
      parsed.password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );

    if (!user || !passwordOk) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    const publicUser = toPublicUser(user);
    const response = NextResponse.json({ user: publicUser });
    attachSessionCookie(response, request, publicUser);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
