"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/config";
import {
  CAR_CATEGORIES,
  FUEL_TYPES,
  TRANSMISSIONS,
  type Booking,
  type BookingStatus,
  type Car,
  type CarCategory,
  type DashboardStats,
  type FuelType,
  type Transmission,
} from "@/lib/types";

const STATUS_BADGES: Record<BookingStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-blue-50 text-blue-700 border-blue-200",
  cancelled: "bg-slate-100 text-slate-500 border-slate-200",
};

export function AdminConsole() {
  const [adminKey, setAdminKey] = useState("");
  const [needsAuth, setNeedsAuth] = useState(false);
  const [authProtected, setAuthProtected] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [cars, setCars] = useState<Car[]>([]);
  const [activeTab, setActiveTab] = useState<"bookings" | "fleet">("bookings");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddCar, setShowAddCar] = useState(false);
  const [creatingCar, setCreatingCar] = useState(false);

  const [newCar, setNewCar] = useState({
    brand: "",
    model: "",
    year: new Date().getFullYear(),
    category: "Sedan" as CarCategory,
    dailyRate: 65,
    seats: 5,
    transmission: "Automatic" as Transmission,
    fuelType: "Petrol" as FuelType,
    plateNumber: "",
    location: "Downtown Branch",
    accentColor: "#2563eb",
    features: "Bluetooth, Backup Camera",
  });

  const buildHeaders = useCallback(
    (keyOverride?: string): HeadersInit => {
      const key = (keyOverride ?? adminKey).trim();
      return key
        ? { "Content-Type": "application/json", "x-admin-key": key }
        : { "Content-Type": "application/json" };
    },
    [adminKey],
  );

  const loadData = useCallback(
    async (keyOverride?: string) => {
      setLoading(true);
      setError(null);
      try {
        const headers = buildHeaders(keyOverride);
        const [statsRes, bookingsRes, carsRes] = await Promise.all([
          fetch("/api/admin/stats", { headers }),
          fetch("/api/bookings", { headers }),
          fetch("/api/cars"),
        ]);

        if (statsRes.status === 401 || bookingsRes.status === 401) {
          setNeedsAuth(true);
          setLoading(false);
          return;
        }

        if (!statsRes.ok || !bookingsRes.ok || !carsRes.ok) {
          throw new Error("Failed to load dashboard data.");
        }

        const statsJson = (await statsRes.json()) as {
          data: DashboardStats;
          authProtected: boolean;
        };
        const bookingsJson = (await bookingsRes.json()) as { data: Booking[] };
        const carsJson = (await carsRes.json()) as { data: Car[] };

        setNeedsAuth(false);
        setAuthProtected(statsJson.authProtected);
        setStats(statsJson.data);
        setBookings(bookingsJson.data);
        setCars(carsJson.data);
      } catch (err) {
        setError((err as Error).message || "Unable to fetch admin data.");
      } finally {
        setLoading(false);
      }
    },
    [buildHeaders],
  );

  useEffect(() => {
    const saved = window.sessionStorage.getItem("rana-admin-key") || "";
    if (saved) setAdminKey(saved);
    void loadData(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    window.sessionStorage.setItem("rana-admin-key", adminKey.trim());
    void loadData(adminKey.trim());
  }

  async function updateBooking(id: string, status: BookingStatus) {
    setError(null);
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: buildHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const json = (await res.json()) as { error?: string };
      setError(json.error || "Could not update booking status.");
      return;
    }
    await loadData();
  }

  async function removeBooking(id: string) {
    setError(null);
    const res = await fetch(`/api/bookings/${id}`, {
      method: "DELETE",
      headers: buildHeaders(),
    });
    if (!res.ok) {
      const json = (await res.json()) as { error?: string };
      setError(json.error || "Could not delete booking.");
      return;
    }
    await loadData();
  }

  async function toggleCarAvailability(car: Car) {
    setError(null);
    const res = await fetch(`/api/cars/${car.id}`, {
      method: "PATCH",
      headers: buildHeaders(),
      body: JSON.stringify({ available: !car.available }),
    });
    if (!res.ok) {
      const json = (await res.json()) as { error?: string };
      setError(json.error || "Could not update vehicle.");
      return;
    }
    await loadData();
  }

  async function removeCar(id: string) {
    setError(null);
    const res = await fetch(`/api/cars/${id}`, {
      method: "DELETE",
      headers: buildHeaders(),
    });
    if (!res.ok) {
      const json = (await res.json()) as { error?: string };
      setError(json.error || "Could not delete vehicle.");
      return;
    }
    await loadData();
  }

  async function handleCreateCar(e: React.FormEvent) {
    e.preventDefault();
    setCreatingCar(true);
    setError(null);

    try {
      const features = newCar.features
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean);

      const res = await fetch("/api/cars", {
        method: "POST",
        headers: buildHeaders(),
        body: JSON.stringify({
          ...newCar,
          year: Number(newCar.year),
          dailyRate: Number(newCar.dailyRate),
          seats: Number(newCar.seats),
          features,
        }),
      });

      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Could not add vehicle.");
        return;
      }

      setShowAddCar(false);
      setNewCar({
        brand: "",
        model: "",
        year: new Date().getFullYear(),
        category: "Sedan",
        dailyRate: 65,
        seats: 5,
        transmission: "Automatic",
        fuelType: "Petrol",
        plateNumber: "",
        location: "Downtown Branch",
        accentColor: "#2563eb",
        features: "Bluetooth, Backup Camera",
      });
      await loadData();
    } finally {
      setCreatingCar(false);
    }
  }

  if (needsAuth) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 text-slate-900">
          <KeyRound className="h-5 w-5 text-brand-600" />
          <h2 className="text-lg font-semibold">Admin Key Required</h2>
        </div>
        <p className="mt-2 text-sm text-slate-500">
          Enter your configured <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">ADMIN_API_KEY</code> to manage bookings and fleet.
        </p>
        <form onSubmit={handleUnlock} className="mt-4 space-y-3">
          <input
            type="password"
            required
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            placeholder="Enter admin API key"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
          >
            Unlock Dashboard
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Console
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage incoming reservations and fleet availability.
            {!authProtected ? (
              <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                Demo mode (set ADMIN_API_KEY to lock)
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("fleet");
              setShowAddCar((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            Add Vehicle
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Fleet Size
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {stats?.totalCars ?? "–"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats?.availableCars ?? 0} currently available
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Total Bookings
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {stats?.totalBookings ?? "–"}
          </p>
          <p className="mt-1 text-xs text-slate-500">All statuses</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Pending Review
          </p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {stats?.pendingBookings ?? "–"}
          </p>
          <p className="mt-1 text-xs text-slate-500">Awaiting confirmation</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Confirmed Revenue
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {stats ? formatCurrency(stats.confirmedRevenue) : "–"}
          </p>
          <p className="mt-1 text-xs text-slate-500">Confirmed + completed</p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab("bookings")}
          className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            activeTab === "bookings"
              ? "border-brand-600 text-brand-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          Bookings ({bookings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("fleet")}
          className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            activeTab === "fleet"
              ? "border-brand-600 text-brand-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          Fleet ({cars.length})
        </button>
      </div>

      {showAddCar && activeTab === "fleet" ? (
        <form
          onSubmit={handleCreateCar}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Add new vehicle
            </h2>
            <button
              type="button"
              onClick={() => setShowAddCar(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm">
              <span className="font-medium text-slate-700">Brand</span>
              <input
                required
                value={newCar.brand}
                onChange={(e) => setNewCar({ ...newCar, brand: e.target.value })}
                placeholder="Honda"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Model</span>
              <input
                required
                value={newCar.model}
                onChange={(e) => setNewCar({ ...newCar, model: e.target.value })}
                placeholder="Civic Touring"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Year</span>
              <input
                required
                type="number"
                value={newCar.year}
                onChange={(e) =>
                  setNewCar({ ...newCar, year: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Plate number</span>
              <input
                required
                value={newCar.plateNumber}
                onChange={(e) =>
                  setNewCar({ ...newCar, plateNumber: e.target.value })
                }
                placeholder="RCR-8821"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Category</span>
              <select
                value={newCar.category}
                onChange={(e) =>
                  setNewCar({
                    ...newCar,
                    category: e.target.value as CarCategory,
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {CAR_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Daily rate</span>
              <input
                required
                type="number"
                min={1}
                value={newCar.dailyRate}
                onChange={(e) =>
                  setNewCar({ ...newCar, dailyRate: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Seats</span>
              <input
                required
                type="number"
                min={2}
                max={15}
                value={newCar.seats}
                onChange={(e) =>
                  setNewCar({ ...newCar, seats: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Transmission</span>
              <select
                value={newCar.transmission}
                onChange={(e) =>
                  setNewCar({
                    ...newCar,
                    transmission: e.target.value as Transmission,
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {TRANSMISSIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Fuel type</span>
              <select
                value={newCar.fuelType}
                onChange={(e) =>
                  setNewCar({
                    ...newCar,
                    fuelType: e.target.value as FuelType,
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {FUEL_TYPES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm sm:col-span-2">
              <span className="font-medium text-slate-700">Location</span>
              <input
                required
                value={newCar.location}
                onChange={(e) =>
                  setNewCar({ ...newCar, location: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Color accent</span>
              <input
                type="color"
                value={newCar.accentColor}
                onChange={(e) =>
                  setNewCar({ ...newCar, accentColor: e.target.value })
                }
                className="mt-1 h-10 w-full cursor-pointer rounded-xl border border-slate-200 p-1"
              />
            </label>
          </div>

          <label className="mt-4 block text-sm">
            <span className="font-medium text-slate-700">
              Features (comma-separated)
            </span>
            <input
              value={newCar.features}
              onChange={(e) =>
                setNewCar({ ...newCar, features: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </label>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddCar(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingCar}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:bg-slate-300"
            >
              {creatingCar ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Save Vehicle
            </button>
          </div>
        </form>
      ) : null}

      {activeTab === "bookings" ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    No bookings yet.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">
                        {b.customerName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {b.customerEmail}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{b.carName}</p>
                      <p className="text-xs text-slate-500">
                        {b.pickupLocation}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{formatDate(b.startDate)}</p>
                      <p className="text-xs text-slate-400">
                        to {formatDate(b.endDate)} ({b.totalDays}d)
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {formatCurrency(b.totalPrice)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_BADGES[b.status]}`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {b.status === "pending" ? (
                          <button
                            type="button"
                            onClick={() => void updateBooking(b.id, "confirmed")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Confirm
                          </button>
                        ) : null}
                        {b.status === "confirmed" ? (
                          <button
                            type="button"
                            onClick={() => void updateBooking(b.id, "completed")}
                            className="rounded-lg bg-brand-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
                          >
                            Complete
                          </button>
                        ) : null}
                        {b.status === "pending" || b.status === "confirmed" ? (
                          <button
                            type="button"
                            onClick={() => void updateBooking(b.id, "cancelled")}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                          >
                            Cancel
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => void removeBooking(b.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="Delete booking"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Plate</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Rate</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cars.map((car) => (
                <tr key={car.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{car.name}</p>
                    <p className="text-xs text-slate-500">
                      {car.year} &middot; {car.transmission} &middot;{" "}
                      {car.fuelType}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{car.category}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {car.plateNumber}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{car.location}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {formatCurrency(car.dailyRate)}/d
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void toggleCarAvailability(car)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        car.available
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {car.available ? "Available" : "Paused"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void removeCar(car.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Delete vehicle"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
