import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { StoreError } from "./store";

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        details: error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  if (error instanceof StoreError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  console.error("[API Error]", error);
  return NextResponse.json(
    { error: "Internal server error." },
    { status: 500 },
  );
}
