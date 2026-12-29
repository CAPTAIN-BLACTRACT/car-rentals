import Link from "next/link";
import { AGENCY_NAME } from "@/lib/config";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6">
        <p>
          &copy; {new Date().getFullYear()} {AGENCY_NAME}. Built for fast
          serverless deployment.
        </p>
        <div className="flex items-center gap-5">
          <Link href="/#fleet" className="hover:text-slate-900">
            Browse Fleet
          </Link>
          <Link href="/admin" className="hover:text-slate-900">
            Admin Console
          </Link>
          <Link href="/api/health" className="hover:text-slate-900">
            API Status
          </Link>
        </div>
      </div>
    </footer>
  );
}
