import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { attachSessionCookie, hashPassword } from "@/lib/auth";
import { createUser, findUserByEmail } from "@/lib/store";
import { registerSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    // Validates name, email, and password length (min 8, max 128 chars).
    const parsed = registerSchema.parse(body);

    // Check if an account with this email already exists before hashing.
    const existingUser = await findUserByEmail(parsed.email);
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    const passwordHash = await hashPassword(parsed.password);

    // Self-registration always receives the "customer" role.
    const user = await createUser({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
      role: "customer",
    });

    const response = NextResponse.json({ user }, { status: 201 });
    attachSessionCookie(response, request, user);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
