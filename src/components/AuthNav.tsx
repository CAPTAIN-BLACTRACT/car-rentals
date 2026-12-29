"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import type { PublicUser } from "@/lib/types";

export function AuthNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<Pick<PublicUser, "id" | "name" | "email" | "role"> | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((json: { user: Pick<PublicUser, "id" | "name" | "email" | "role"> | null }) => {
        if (active) {
          setUser(json.user ?? null);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  if (!loaded) {
    return <div className="h-9 w-24" aria-hidden="true" />;
  }

  if (user) {
    return (
      <div className="ml-1 flex items-center gap-2">
        <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 sm:inline-flex">
          {user.name}
          {user.role === "admin" ? (
            <span className="ml-1.5 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">
              Admin
            </span>
          ) : null}
        </span>
        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={loggingOut}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </div>
    );
  }

  return (
    <div className="ml-1 flex items-center gap-1.5">
      <Link
        href="/login"
        className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
      >
        Log in
      </Link>
      <Link
        href="/register"
        className="rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
      >
        Register
      </Link>
    </div>
  );
}
