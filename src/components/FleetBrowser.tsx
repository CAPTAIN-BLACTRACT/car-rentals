"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Fuel,
  Gauge,
  MapPin,
  Search,
  Users,
  X,
} from "lucide-react";
import { formatCurrency } from "@/lib/config";
import { CAR_CATEGORIES, type Car, type CarCategory } from "@/lib/types";
import { CarVisual } from "./CarVisual";

interface FleetBrowserProps {
  initialCars: Car[];
}

export function FleetBrowser({ initialCars }: FleetBrowserProps) {
  const [cars, setCars] = useState<Car[]>(initialCars);
  const [selectedCategory, setSelectedCategory] = useState<CarCategory | "All">(
    "All",
  );
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (selectedCategory !== "All") {
          params.set("category", selectedCategory);
        }
        if (search.trim()) {
          params.set("search", search.trim());
        }
        if (startDate && endDate && endDate > startDate) {
          params.set("startDate", startDate);
          params.set("endDate", endDate);
        }

        const res = await fetch(`/api/cars?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to load fleet.");
        const json = (await res.json()) as { data: Car[] };
        setCars(json.data);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Could not refresh fleet. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [selectedCategory, search, startDate, endDate]);

  const hasFilters =
    selectedCategory !== "All" ||
    search.trim().length > 0 ||
    startDate.length > 0 ||
    endDate.length > 0;

  function resetFilters() {
    setSelectedCategory("All");
    setSearch("");
    setStartDate("");
    setEndDate("");
  }

  const bookingQuery =
    startDate && endDate && endDate > startDate
      ? `?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`
      : "";

  return (
    <section id="fleet" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brand, model, or location..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="relative md:col-span-3">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Pickup date"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="relative md:col-span-3">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="Return date"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="flex items-center md:col-span-1">
            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="flex w-full items-center justify-center gap-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
                title="Clear filters"
              >
                <X className="h-4 w-4" />
                <span className="md:hidden">Clear</span>
              </button>
            ) : (
              <div className="hidden h-10 w-full items-center justify-center rounded-xl bg-slate-50 text-xs font-medium text-slate-400 md:flex">
                {cars.length}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {(["All", ...CAR_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            );
          })}
          {loading ? (
            <span className="ml-auto text-xs text-slate-400">Updating...</span>
          ) : (
            <span className="ml-auto text-xs text-slate-500">
              {cars.length} vehicle{cars.length === 1 ? "" : "s"} shown
            </span>
          )}
        </div>
      </div>

      {error ? (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {cars.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="text-base font-medium text-slate-900">
            No matching vehicles found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search or selecting different rental dates.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cars.map((car) => (
            <article
              key={car.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <CarVisual
                category={car.category}
                accentColor={car.accentColor}
                label={car.category}
              />

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      {car.name}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5" />
                      {car.location} &middot; {car.year}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-slate-900">
                      {formatCurrency(car.dailyRate)}
                    </p>
                    <p className="text-[11px] text-slate-500">per day</p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    <span>{car.seats} seats</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Gauge className="h-3.5 w-3.5 text-slate-400" />
                    <span className="truncate">{car.transmission}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Fuel className="h-3.5 w-3.5 text-slate-400" />
                    <span className="truncate">{car.fuelType}</span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 pt-1">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                      car.available
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        car.available ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                    />
                    {car.available ? "Available" : "Unavailable"}
                  </span>

                  <Link
                    href={`/cars/${car.id}${bookingQuery}`}
                    className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700"
                  >
                    {car.available ? "Reserve" : "View Details"}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
