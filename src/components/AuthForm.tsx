"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { PublicUser } from "@/lib/types";

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (isRegister && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? { name, email, password }
        : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = (await res.json()) as {
        user?: PublicUser;
        error?: string;
        details?: Record<string, string[]>;
      };

      if (!res.ok || !json.user) {
        const firstFieldError = json.details
          ? Object.values(json.details).flat()[0]
          : undefined;
        setError(firstFieldError || json.error || "Authentication failed.");
        return;
      }

      router.push(json.user.role === "admin" ? "/admin" : "/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        {isRegister ? "Create an account" : "Welcome back"}
      </h1>
      <p className="mt-1.5 text-sm text-slate-500">
        {isRegister
          ? "Register to book vehicles and track your reservations."
          : "Sign in with your email and password."}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {isRegister ? (
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Full name</span>
            <input
              type="text"
              required
              autoComplete="name"
              placeholder="Jordan Rivera"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </label>
        ) : null}

        <label className="block text-sm">
          <span className="font-medium text-slate-700">Email address</span>
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-slate-700">Password</span>
          <input
            type="password"
            required
            minLength={isRegister ? 8 : 1}
            autoComplete={isRegister ? "new-password" : "current-password"}
            placeholder={isRegister ? "At least 8 characters" : "Enter password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>

        {isRegister ? (
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Confirm password</span>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </label>
        ) : null}

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:bg-slate-300"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {isRegister ? "Creating account..." : "Signing in..."}
            </>
          ) : isRegister ? (
            "Create Account"
          ) : (
            "Log In"
          )}
        </button>
      </form>

      {!isRegister ? (
        <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-600">
          <p className="font-semibold text-slate-700">Demo accounts</p>
          <p className="mt-1">
            Admin: <code className="rounded bg-white px-1 py-0.5">admin@ranacars.local</code> /{" "}
            <code className="rounded bg-white px-1 py-0.5">admin1234</code>
          </p>
          <p className="mt-1">
            Customer: <code className="rounded bg-white px-1 py-0.5">demo@ranacars.local</code> /{" "}
            <code className="rounded bg-white px-1 py-0.5">demo1234</code>
          </p>
        </div>
      ) : null}

      <p className="mt-6 text-center text-sm text-slate-500">
        {isRegister ? "Already have an account? " : "Don't have an account? "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-semibold text-brand-600 hover:text-brand-700"
        >
          {isRegister ? "Log in" : "Register"}
        </Link>
      </p>
    </div>
  );
}
