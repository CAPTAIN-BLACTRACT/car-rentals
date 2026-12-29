import Link from "next/link";
import { CalendarCheck, ShieldCheck, Zap } from "lucide-react";
import { FleetBrowser } from "@/components/FleetBrowser";
import { AGENCY_NAME } from "@/lib/config";
import { listCars } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cars = await listCars();

  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              Instant Online Reservations
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Rent the right car with {AGENCY_NAME}.
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-slate-600">
              Transparent daily rates, live date availability checks, and
              hassle-free pickup across all branches.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/#fleet"
                className="rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
              >
                Browse Available Cars
              </Link>
              <Link
                href="/admin"
                className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Open Admin Console
              </Link>
            </div>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Real-time date checks
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Prevents double-booking automatically on the server.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Transparent pricing
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Totals are calculated server-side from daily fleet rates.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <Zap className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Serverless ready
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Frontend and REST API bundled together for Vercel.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <FleetBrowser initialCars={cars} />
    </>
  );
}
