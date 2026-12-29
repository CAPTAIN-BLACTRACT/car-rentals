import crypto from "node:crypto";
import type {
  Booking,
  BookingStatus,
  Car,
  CarCategory,
  DashboardStats,
} from "./types";
import {
  calculateRentalDays,
  datesOverlap,
  type CreateBookingInput,
  type CreateCarInput,
  type UpdateCarInput,
} from "./validation";

/**
 * In-memory boilerplate data store.
 *
 * IMPORTANT FOR PRODUCTION:
 * Serverless platforms (like Vercel) run isolated instances that can cold-start
 * or scale horizontally, so in-memory changes are NOT durable across deployments
 * or concurrent instances. Replace these functions with your database client
 * (e.g., Neon Postgres, Supabase, Turso + Drizzle/Prisma) using DATABASE_URL.
 * Keep the exported function signatures so API routes and pages stay untouched.
 */

interface StoreState {
  cars: Car[];
  bookings: Booking[];
}

function addDaysFromToday(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function createSeedState(): StoreState {
  const now = new Date().toISOString();

  const cars: Car[] = [
    {
      id: "car-corolla-2024",
      name: "Toyota Corolla LE",
      brand: "Toyota",
      model: "Corolla LE",
      year: 2024,
      category: "Sedan",
      dailyRate: 49,
      seats: 5,
      transmission: "Automatic",
      fuelType: "Hybrid",
      plateNumber: "RCR-1042",
      location: "Downtown Branch",
      available: true,
      accentColor: "#2563eb",
      features: ["Apple CarPlay", "Backup Camera", "Adaptive Cruise", "Bluetooth"],
      createdAt: now,
    },
    {
      id: "car-rav4-2024",
      name: "Toyota RAV4 XLE",
      brand: "Toyota",
      model: "RAV4 XLE",
      year: 2024,
      category: "SUV",
      dailyRate: 78,
      seats: 5,
      transmission: "Automatic",
      fuelType: "Petrol",
      plateNumber: "RCR-2088",
      location: "Airport Terminal",
      available: true,
      accentColor: "#0f766e",
      features: ["AWD", "Roof Rack", "Lane Assist", "Dual-Zone AC"],
      createdAt: now,
    },
    {
      id: "car-swift-2023",
      name: "Suzuki Swift GLX",
      brand: "Suzuki",
      model: "Swift GLX",
      year: 2023,
      category: "Economy",
      dailyRate: 35,
      seats: 5,
      transmission: "Manual",
      fuelType: "Petrol",
      plateNumber: "RCR-3115",
      location: "Downtown Branch",
      available: true,
      accentColor: "#d97706",
      features: ["Fuel Efficient", "Compact Parking", "USB-C", "Keyless Entry"],
      createdAt: now,
    },
    {
      id: "car-model3-2025",
      name: "Tesla Model 3",
      brand: "Tesla",
      model: "Model 3",
      year: 2025,
      category: "Luxury",
      dailyRate: 115,
      seats: 5,
      transmission: "Automatic",
      fuelType: "Electric",
      plateNumber: "RCR-4001",
      location: "Airport Terminal",
      available: true,
      accentColor: "#4f46e5",
      features: ["330mi Range", "Autopilot", "Glass Roof", "Supercharging"],
      createdAt: now,
    },
    {
      id: "car-bmw3-2024",
      name: "BMW 330i Sport",
      brand: "BMW",
      model: "330i Sport",
      year: 2024,
      category: "Luxury",
      dailyRate: 129,
      seats: 5,
      transmission: "Automatic",
      fuelType: "Petrol",
      plateNumber: "RCR-5520",
      location: "City Center Hub",
      available: true,
      accentColor: "#1e293b",
      features: ["Leather Seats", "Sunroof", "Heads-Up Display", "Premium Audio"],
      createdAt: now,
    },
    {
      id: "car-sienna-2024",
      name: "Toyota Sienna XSE",
      brand: "Toyota",
      model: "Sienna XSE",
      year: 2024,
      category: "Van",
      dailyRate: 96,
      seats: 8,
      transmission: "Automatic",
      fuelType: "Hybrid",
      plateNumber: "RCR-6703",
      location: "Airport Terminal",
      available: true,
      accentColor: "#475569",
      features: ["8 Seats", "Power Sliding Doors", "Large Cargo", "Tri-Zone AC"],
      createdAt: now,
    },
  ];

  const b1Start = addDaysFromToday(2);
  const b1End = addDaysFromToday(5);
  const b2Start = addDaysFromToday(7);
  const b2End = addDaysFromToday(10);

  const bookings: Booking[] = [
    {
      id: "bk-sample-1",
      carId: "car-rav4-2024",
      carName: "Toyota RAV4 XLE",
      customerName: "Aarav Patel",
      customerEmail: "aarav@example.com",
      customerPhone: "+1-555-0142",
      pickupLocation: "Airport Terminal",
      startDate: b1Start,
      endDate: b1End,
      totalDays: calculateRentalDays(b1Start, b1End),
      dailyRate: 78,
      totalPrice: 78 * calculateRentalDays(b1Start, b1End),
      status: "confirmed",
      notes: "Flight arrives at 10:30 AM.",
      createdAt: now,
    },
    {
      id: "bk-sample-2",
      carId: "car-corolla-2024",
      carName: "Toyota Corolla LE",
      customerName: "Maya Lin",
      customerEmail: "maya@example.com",
      customerPhone: "+1-555-0198",
      pickupLocation: "Downtown Branch",
      startDate: b2Start,
      endDate: b2End,
      totalDays: calculateRentalDays(b2Start, b2End),
      dailyRate: 49,
      totalPrice: 49 * calculateRentalDays(b2Start, b2End),
      status: "pending",
      createdAt: now,
    },
  ];

  return { cars, bookings };
}

const globalStore = globalThis as unknown as {
  __ranaRentalStore?: StoreState;
};

function getStore(): StoreState {
  if (!globalStore.__ranaRentalStore) {
    globalStore.__ranaRentalStore = createSeedState();
  }
  return globalStore.__ranaRentalStore;
}

export class StoreError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export interface CarFilters {
  category?: CarCategory;
  search?: string;
  availableOnly?: boolean;
  startDate?: string;
  endDate?: string;
}

export async function listCars(filters: CarFilters = {}): Promise<Car[]> {
  const { cars, bookings } = getStore();
  const query = filters.search?.trim().toLowerCase();

  return cars.filter((car) => {
    if (filters.category && car.category !== filters.category) return false;
    if (filters.availableOnly && !car.available) return false;

    if (query) {
      const haystack = `${car.name} ${car.brand} ${car.model} ${car.category} ${car.location}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (filters.startDate && filters.endDate) {
      const hasConflict = bookings.some(
        (b) =>
          b.carId === car.id &&
          b.status !== "cancelled" &&
          datesOverlap(b.startDate, b.endDate, filters.startDate!, filters.endDate!),
      );
      if (hasConflict) return false;
    }

    return true;
  });
}

export async function getCarById(id: string): Promise<Car | null> {
  return getStore().cars.find((car) => car.id === id) ?? null;
}

export async function createCar(input: CreateCarInput): Promise<Car> {
  const store = getStore();
  const duplicatePlate = store.cars.some(
    (c) => c.plateNumber.toLowerCase() === input.plateNumber.toLowerCase(),
  );
  if (duplicatePlate) {
    throw new StoreError("A vehicle with this plate number already exists.", 409);
  }

  const car: Car = {
    id: `car-${crypto.randomUUID().slice(0, 8)}`,
    name: `${input.brand} ${input.model}`,
    ...input,
    createdAt: new Date().toISOString(),
  };

  store.cars.unshift(car);
  return car;
}

export async function updateCar(
  id: string,
  input: UpdateCarInput,
): Promise<Car> {
  const store = getStore();
  const index = store.cars.findIndex((car) => car.id === id);
  if (index === -1) {
    throw new StoreError("Vehicle not found.", 404);
  }

  const existing = store.cars[index];
  const updatedBrand = input.brand ?? existing.brand;
  const updatedModel = input.model ?? existing.model;

  if (
    input.plateNumber &&
    input.plateNumber.toLowerCase() !== existing.plateNumber.toLowerCase()
  ) {
    const duplicate = store.cars.some(
      (c) =>
        c.id !== id &&
        c.plateNumber.toLowerCase() === input.plateNumber!.toLowerCase(),
    );
    if (duplicate) {
      throw new StoreError("A vehicle with this plate number already exists.", 409);
    }
  }

  const updated: Car = {
    ...existing,
    ...input,
    name: `${updatedBrand} ${updatedModel}`,
  };

  store.cars[index] = updated;
  return updated;
}

export async function deleteCar(id: string): Promise<void> {
  const store = getStore();
  const index = store.cars.findIndex((car) => car.id === id);
  if (index === -1) {
    throw new StoreError("Vehicle not found.", 404);
  }
  store.cars.splice(index, 1);
}

export interface BookingFilters {
  status?: BookingStatus;
  carId?: string;
}

export async function listBookings(
  filters: BookingFilters = {},
): Promise<Booking[]> {
  return getStore().bookings.filter((booking) => {
    if (filters.status && booking.status !== filters.status) return false;
    if (filters.carId && booking.carId !== filters.carId) return false;
    return true;
  });
}

export async function getBookingById(id: string): Promise<Booking | null> {
  return getStore().bookings.find((booking) => booking.id === id) ?? null;
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  const store = getStore();
  const car = store.cars.find((c) => c.id === input.carId);
  if (!car) {
    throw new StoreError("Selected vehicle not found.", 404);
  }
  if (!car.available) {
    throw new StoreError("This vehicle is currently unavailable for booking.", 409);
  }

  const hasOverlap = store.bookings.some(
    (b) =>
      b.carId === car.id &&
      b.status !== "cancelled" &&
      datesOverlap(b.startDate, b.endDate, input.startDate, input.endDate),
  );
  if (hasOverlap) {
    throw new StoreError(
      "This vehicle is already booked for the selected dates.",
      409,
    );
  }

  const totalDays = calculateRentalDays(input.startDate, input.endDate);
  const totalPrice = Number((totalDays * car.dailyRate).toFixed(2));

  const booking: Booking = {
    id: `bk-${crypto.randomUUID().slice(0, 8)}`,
    carId: car.id,
    carName: car.name,
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    customerPhone: input.customerPhone,
    pickupLocation: input.pickupLocation,
    startDate: input.startDate,
    endDate: input.endDate,
    totalDays,
    dailyRate: car.dailyRate,
    totalPrice,
    status: "pending",
    notes: input.notes,
    createdAt: new Date().toISOString(),
  };

  store.bookings.unshift(booking);
  return booking;
}

export async function updateBookingStatus(
  id: string,
  nextStatus: BookingStatus,
): Promise<Booking> {
  const store = getStore();
  const index = store.bookings.findIndex((b) => b.id === id);
  if (index === -1) {
    throw new StoreError("Booking not found.", 404);
  }

  const booking = store.bookings[index];
  if (booking.status === nextStatus) {
    return booking;
  }

  if (!ALLOWED_TRANSITIONS[booking.status].includes(nextStatus)) {
    throw new StoreError(
      `Cannot transition booking from "${booking.status}" to "${nextStatus}".`,
      409,
    );
  }

  const updated: Booking = { ...booking, status: nextStatus };
  store.bookings[index] = updated;
  return updated;
}

export async function deleteBooking(id: string): Promise<void> {
  const store = getStore();
  const index = store.bookings.findIndex((b) => b.id === id);
  if (index === -1) {
    throw new StoreError("Booking not found.", 404);
  }
  store.bookings.splice(index, 1);
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const { cars, bookings } = getStore();
  const confirmedRevenue = bookings
    .filter((b) => b.status === "confirmed" || b.status === "completed")
    .reduce((sum, b) => sum + b.totalPrice, 0);

  return {
    totalCars: cars.length,
    availableCars: cars.filter((c) => c.available).length,
    totalBookings: bookings.length,
    pendingBookings: bookings.filter((b) => b.status === "pending").length,
    confirmedRevenue,
  };
}
