import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Fuel,
  Gauge,
  MapPin,
  Users,
} from "lucide-react";
import { BookingForm } from "@/components/BookingForm";
import { CarVisual } from "@/components/CarVisual";
import { getCarById } from "@/lib/store";
import { isValidIsoDate } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface CarDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ startDate?: string; endDate?: string }>;
}

export default async function CarDetailPage({
  params,
  searchParams,
}: CarDetailPageProps) {
  const { id } = await params;
  const { startDate, endDate } = await searchParams;
  const car = await getCarById(id);

  if (!car) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href="/#fleet"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to fleet
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <CarVisual
              category={car.category}
              accentColor={car.accentColor}
              label={`${car.year} ${car.category}`}
              className="h-64 sm:h-72"
            />
            <div className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    {car.name}
                  </h1>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                    <MapPin className="h-4 w-4" />
                    {car.location} &middot; Plate{" "}
                    <span className="font-mono text-xs">{car.plateNumber}</span>
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    car.available
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {car.available ? "Available to book" : "Currently unavailable"}
                </span>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex items-center gap-2 text-slate-700">
                  <Users className="h-4 w-4 text-brand-600" />
                  <span>{car.seats} seats</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Gauge className="h-4 w-4 text-brand-600" />
                  <span>{car.transmission}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Fuel className="h-4 w-4 text-brand-600" />
                  <span>{car.fuelType}</span>
                </div>
              </div>

              {car.features.length > 0 ? (
                <div className="mt-6">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Included features
                  </h2>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {car.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-center gap-2 text-sm text-slate-600"
                      >
                        <Check className="h-4 w-4 text-emerald-600" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <BookingForm
            car={car}
            initialStartDate={
              startDate && isValidIsoDate(startDate) ? startDate : undefined
            }
            initialEndDate={
              endDate && isValidIsoDate(endDate) ? endDate : undefined
            }
          />
        </div>
      </div>
    </div>
  );
}
