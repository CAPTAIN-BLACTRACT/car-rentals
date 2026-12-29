"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/config";
import type { Booking, Car } from "@/lib/types";
import { calculateRentalDays } from "@/lib/validation";

interface BookingFormProps {
  car: Car;
  initialStartDate?: string;
  initialEndDate?: string;
}

function defaultDateOffset(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function BookingForm({
  car,
  initialStartDate,
  initialEndDate,
}: BookingFormProps) {
  const [startDate, setStartDate] = useState(
    initialStartDate || defaultDateOffset(1),
  );
  const [endDate, setEndDate] = useState(
    initialEndDate || defaultDateOffset(4),
  );
  const [pickupLocation, setPickupLocation] = useState(car.location);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  const days = useMemo(
    () => (startDate && endDate ? calculateRentalDays(startDate, endDate) : 0),
    [startDate, endDate],
  );
  const estimatedTotal = days * car.dailyRate;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId: car.id,
          startDate,
          endDate,
          pickupLocation,
          customerName,
          customerEmail,
          customerPhone,
          notes: notes.trim() || undefined,
        }),
      });

      const json = (await res.json()) as {
        data?: Booking;
        error?: string;
      };

      if (!res.ok || !json.data) {
        setError(json.error || "Unable to complete booking.");
        return;
      }

      setConfirmed(json.data);
    } catch {
      setError("Network error while submitting your booking.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmed) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
        <div className="flex items-center gap-2.5 text-emerald-800">
          <CheckCircle2 className="h-6 w-6" />
          <h2 className="text-lg font-semibold">Booking request received</h2>
        </div>
        <p className="mt-2 text-sm text-emerald-900/80">
          Reference ID:{" "}
          <span className="font-mono font-semibold">{confirmed.id}</span>
        </p>

        <dl className="mt-4 space-y-2 rounded-xl bg-white p-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500">Vehicle</dt>
            <dd className="font-medium text-slate-900">{confirmed.carName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Dates</dt>
            <dd className="font-medium text-slate-900">
              {formatDate(confirmed.startDate)} &ndash;{" "}
              {formatDate(confirmed.endDate)} ({confirmed.totalDays}d)
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Pickup</dt>
            <dd className="font-medium text-slate-900">
              {confirmed.pickupLocation}
            </dd>
          </div>
          <div className="flex justify-between border-t border-slate-100 pt-2">
            <dt className="font-medium text-slate-700">Total</dt>
            <dd className="font-bold text-slate-900">
              {formatCurrency(confirmed.totalPrice)}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/"
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Back to Fleet
          </Link>
          <Link
            href="/admin"
            className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-50"
          >
            View in Admin
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Reserve this vehicle
        </h2>
        <p className="text-sm text-slate-500">
          <span className="text-xl font-bold text-slate-900">
            {formatCurrency(car.dailyRate)}
          </span>
          /day
        </p>
      </div>

      {!car.available ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This vehicle is currently marked unavailable. Check back later or pick
          another car from the fleet.
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium text-slate-700">Pickup date</span>
          <input
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-slate-700">Return date</span>
          <input
            type="date"
            required
            value={endDate}
            min={startDate || undefined}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>
      </div>

      <label className="mt-4 block text-sm">
        <span className="font-medium text-slate-700">Pickup location</span>
        <input
          type="text"
          required
          value={pickupLocation}
          onChange={(e) => setPickupLocation(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </label>

      <label className="mt-4 block text-sm">
        <span className="font-medium text-slate-700">Full name</span>
        <input
          type="text"
          required
          placeholder="Jordan Rivera"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </label>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium text-slate-700">Email</span>
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-slate-700">Phone</span>
          <input
            type="tel"
            required
            placeholder="+1 555 0100"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>
      </div>

      <label className="mt-4 block text-sm">
        <span className="font-medium text-slate-700">
          Notes <span className="font-normal text-slate-400">(optional)</span>
        </span>
        <textarea
          rows={2}
          placeholder="Flight number, child seat request, arrival time..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </label>

      <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm">
        <div className="flex justify-between text-slate-600">
          <span>
            {formatCurrency(car.dailyRate)} &times; {days} day
            {days === 1 ? "" : "s"}
          </span>
          <span>{formatCurrency(estimatedTotal)}</span>
        </div>
        <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 font-semibold text-slate-900">
          <span>Estimated total</span>
          <span>{formatCurrency(estimatedTotal)}</span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Final total is verified server-side on submission.
        </p>
      </div>

      {error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting || !car.available || days < 1}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Submitting...
          </>
        ) : (
          "Confirm Booking Request"
        )}
      </button>
    </form>
  );
}
