import crypto from "node:crypto";
import { hashPasswordSync } from "./auth";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";
import type {
  Booking,
  BookingStatus,
  Car,
  CarCategory,
  DashboardStats,
  FuelType,
  PublicUser,
  Transmission,
  User,
  UserRole,
} from "./types";
import {
  calculateRentalDays,
  datesOverlap,
  type CreateBookingInput,
  type CreateCarInput,
  type UpdateCarInput,
} from "./validation";

/**
 * Dual-mode repository backed by Supabase Postgres when SUPABASE_URL and
 * SUPABASE_SERVICE_ROLE_KEY are configured, with an automatic in-memory
 * fallback so local demos still run before Supabase keys are added.
 */

interface CarRow {
  id: string;
  name: string;
  brand: string;
  model: string;
  year: number;
  category: CarCategory;
  daily_rate: number | string;
  seats: number;
  transmission: Transmission;
  fuel_type: FuelType;
  plate_number: string;
  location: string;
  available: boolean;
  accent_color: string;
  features: string[] | null;
  created_at: string;
}

interface BookingRow {
  id: string;
  car_id: string;
  car_name: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  pickup_location: string;
  start_date: string;
  end_date: string;
  total_days: number;
  daily_rate: number | string;
  total_price: number | string;
  status: BookingStatus;
  notes: string | null;
  created_at: string;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password_hash: string;
  created_at: string;
}

function mapCarRow(row: CarRow): Car {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    model: row.model,
    year: row.year,
    category: row.category,
    dailyRate: Number(row.daily_rate),
    seats: row.seats,
    transmission: row.transmission,
    fuelType: row.fuel_type,
    plateNumber: row.plate_number,
    location: row.location,
    available: row.available,
    accentColor: row.accent_color,
    features: row.features ?? [],
    createdAt: row.created_at,
  };
}

function mapBookingRow(row: BookingRow): Booking {
  return {
    id: row.id,
    carId: row.car_id,
    carName: row.car_name,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    pickupLocation: row.pickup_location,
    startDate: row.start_date,
    endDate: row.end_date,
    totalDays: row.total_days,
    dailyRate: Number(row.daily_rate),
    totalPrice: Number(row.total_price),
    status: row.status,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  };
}

function mapUserRow(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
  };
}

interface StoreState {
  cars: Car[];
  bookings: Booking[];
  users: User[];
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

  const users: User[] = [
    {
      id: "user-admin-1",
      name: "Agency Admin",
      email: "admin@ranacars.local",
      role: "admin",
      passwordHash: hashPasswordSync("admin1234"),
      createdAt: now,
    },
    {
      id: "user-demo-1",
      name: "Demo Customer",
      email: "demo@ranacars.local",
      role: "customer",
      passwordHash: hashPasswordSync("demo1234"),
      createdAt: now,
    },
  ];

  return { cars, bookings, users };
}

const globalStore = globalThis as unknown as {
  __ranaRentalStore?: StoreState;
  __ranaMemoryWarned?: boolean;
};

function getMemoryStore(): StoreState {
  if (!globalStore.__ranaMemoryWarned) {
    globalStore.__ranaMemoryWarned = true;
    console.warn(
      "[store] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — using in-memory fallback. Data will reset on server restart or cold start.",
    );
  }
  if (!globalStore.__ranaRentalStore) {
    globalStore.__ranaRentalStore = createSeedState();
  }
  return globalStore.__ranaRentalStore;
}

export function getStorageMode(): "supabase" | "memory" {
  return isSupabaseConfigured() ? "supabase" : "memory";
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
  const query = filters.search?.trim().toLowerCase();

  let cars: Car[];
  let activeBookings: Pick<Booking, "carId" | "startDate" | "endDate" | "status">[];

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    let req = supabase
      .from("cars")
      .select("*")
      .order("created_at", { ascending: false });

    if (filters.category) req = req.eq("category", filters.category);
    if (filters.availableOnly) req = req.eq("available", true);

    const { data, error } = await req;
    if (error) throw new StoreError(error.message, 500);
    cars = ((data ?? []) as CarRow[]).map(mapCarRow);

    if (filters.startDate && filters.endDate) {
      const { data: bookingRows, error: bErr } = await supabase
        .from("bookings")
        .select("car_id, start_date, end_date, status")
        .neq("status", "cancelled");
      if (bErr) throw new StoreError(bErr.message, 500);
      activeBookings = (bookingRows ?? []).map((b) => ({
        carId: b.car_id as string,
        startDate: b.start_date as string,
        endDate: b.end_date as string,
        status: b.status as BookingStatus,
      }));
    } else {
      activeBookings = [];
    }
  } else {
    const store = getMemoryStore();
    cars = store.cars.filter((car) => {
      if (filters.category && car.category !== filters.category) return false;
      if (filters.availableOnly && !car.available) return false;
      return true;
    });
    activeBookings = store.bookings.filter((b) => b.status !== "cancelled");
  }

  return cars.filter((car) => {
    if (query) {
      const haystack = `${car.name} ${car.brand} ${car.model} ${car.category} ${car.location}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (filters.startDate && filters.endDate) {
      const hasConflict = activeBookings.some(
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
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .from("cars")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new StoreError(error.message, 500);
    return data ? mapCarRow(data as CarRow) : null;
  }

  return getMemoryStore().cars.find((car) => car.id === id) ?? null;
}

export async function createCar(input: CreateCarInput): Promise<Car> {
  const car: Car = {
    id: `car-${crypto.randomUUID().slice(0, 8)}`,
    name: `${input.brand} ${input.model}`,
    ...input,
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .from("cars")
      .insert({
        id: car.id,
        name: car.name,
        brand: car.brand,
        model: car.model,
        year: car.year,
        category: car.category,
        daily_rate: car.dailyRate,
        seats: car.seats,
        transmission: car.transmission,
        fuel_type: car.fuelType,
        plate_number: car.plateNumber,
        location: car.location,
        available: car.available,
        accent_color: car.accentColor,
        features: car.features,
        created_at: car.createdAt,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new StoreError(
          "A vehicle with this plate number already exists.",
          409,
        );
      }
      throw new StoreError(error.message, 500);
    }

    return mapCarRow(data as CarRow);
  }

  const store = getMemoryStore();
  const duplicatePlate = store.cars.some(
    (c) => c.plateNumber.toLowerCase() === input.plateNumber.toLowerCase(),
  );
  if (duplicatePlate) {
    throw new StoreError("A vehicle with this plate number already exists.", 409);
  }

  store.cars.unshift(car);
  return car;
}

export async function updateCar(
  id: string,
  input: UpdateCarInput,
): Promise<Car> {
  if (isSupabaseConfigured()) {
    const existing = await getCarById(id);
    if (!existing) throw new StoreError("Vehicle not found.", 404);

    const updatedBrand = input.brand ?? existing.brand;
    const updatedModel = input.model ?? existing.model;

    const patch: Record<string, unknown> = {
      name: `${updatedBrand} ${updatedModel}`,
    };
    if (input.brand !== undefined) patch.brand = input.brand;
    if (input.model !== undefined) patch.model = input.model;
    if (input.year !== undefined) patch.year = input.year;
    if (input.category !== undefined) patch.category = input.category;
    if (input.dailyRate !== undefined) patch.daily_rate = input.dailyRate;
    if (input.seats !== undefined) patch.seats = input.seats;
    if (input.transmission !== undefined) patch.transmission = input.transmission;
    if (input.fuelType !== undefined) patch.fuel_type = input.fuelType;
    if (input.plateNumber !== undefined) patch.plate_number = input.plateNumber;
    if (input.location !== undefined) patch.location = input.location;
    if (input.available !== undefined) patch.available = input.available;
    if (input.accentColor !== undefined) patch.accent_color = input.accentColor;
    if (input.features !== undefined) patch.features = input.features;

    const { data, error } = await getSupabaseAdmin()
      .from("cars")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new StoreError(
          "A vehicle with this plate number already exists.",
          409,
        );
      }
      throw new StoreError(error.message, 500);
    }

    return mapCarRow(data as CarRow);
  }

  const store = getMemoryStore();
  const index = store.cars.findIndex((car) => car.id === id);
  if (index === -1) throw new StoreError("Vehicle not found.", 404);

  const existing = store.cars[index];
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
    name: `${input.brand ?? existing.brand} ${input.model ?? existing.model}`,
  };

  store.cars[index] = updated;
  return updated;
}

export async function deleteCar(id: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .from("cars")
      .delete()
      .eq("id", id)
      .select("id");
    if (error) throw new StoreError(error.message, 500);
    if (!data || data.length === 0) {
      throw new StoreError("Vehicle not found.", 404);
    }
    return;
  }

  const store = getMemoryStore();
  const index = store.cars.findIndex((car) => car.id === id);
  if (index === -1) throw new StoreError("Vehicle not found.", 404);
  store.cars.splice(index, 1);
}

export interface BookingFilters {
  status?: BookingStatus;
  carId?: string;
}

export async function listBookings(
  filters: BookingFilters = {},
): Promise<Booking[]> {
  if (isSupabaseConfigured()) {
    let req = getSupabaseAdmin()
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (filters.status) req = req.eq("status", filters.status);
    if (filters.carId) req = req.eq("car_id", filters.carId);

    const { data, error } = await req;
    if (error) throw new StoreError(error.message, 500);
    return ((data ?? []) as BookingRow[]).map(mapBookingRow);
  }

  return getMemoryStore().bookings.filter((booking) => {
    if (filters.status && booking.status !== filters.status) return false;
    if (filters.carId && booking.carId !== filters.carId) return false;
    return true;
  });
}

export async function getBookingById(id: string): Promise<Booking | null> {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .from("bookings")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new StoreError(error.message, 500);
    return data ? mapBookingRow(data as BookingRow) : null;
  }

  return getMemoryStore().bookings.find((booking) => booking.id === id) ?? null;
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  const car = await getCarById(input.carId);
  if (!car) throw new StoreError("Selected vehicle not found.", 404);
  if (!car.available) {
    throw new StoreError("This vehicle is currently unavailable for booking.", 409);
  }

  const existingBookings = await listBookings({ carId: car.id });
  const hasOverlap = existingBookings.some(
    (b) =>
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

  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .from("bookings")
      .insert({
        id: booking.id,
        car_id: booking.carId,
        car_name: booking.carName,
        customer_name: booking.customerName,
        customer_email: booking.customerEmail,
        customer_phone: booking.customerPhone,
        pickup_location: booking.pickupLocation,
        start_date: booking.startDate,
        end_date: booking.endDate,
        total_days: booking.totalDays,
        daily_rate: booking.dailyRate,
        total_price: booking.totalPrice,
        status: booking.status,
        notes: booking.notes ?? null,
        created_at: booking.createdAt,
      })
      .select("*")
      .single();

    if (error) throw new StoreError(error.message, 500);
    return mapBookingRow(data as BookingRow);
  }

  getMemoryStore().bookings.unshift(booking);
  return booking;
}

export async function updateBookingStatus(
  id: string,
  nextStatus: BookingStatus,
): Promise<Booking> {
  const booking = await getBookingById(id);
  if (!booking) throw new StoreError("Booking not found.", 404);
  if (booking.status === nextStatus) return booking;

  if (!ALLOWED_TRANSITIONS[booking.status].includes(nextStatus)) {
    throw new StoreError(
      `Cannot transition booking from "${booking.status}" to "${nextStatus}".`,
      409,
    );
  }

  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .from("bookings")
      .update({ status: nextStatus })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new StoreError(error.message, 500);
    return mapBookingRow(data as BookingRow);
  }

  const store = getMemoryStore();
  const index = store.bookings.findIndex((b) => b.id === id);
  const updated: Booking = { ...booking, status: nextStatus };
  store.bookings[index] = updated;
  return updated;
}

export async function deleteBooking(id: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .from("bookings")
      .delete()
      .eq("id", id)
      .select("id");
    if (error) throw new StoreError(error.message, 500);
    if (!data || data.length === 0) {
      throw new StoreError("Booking not found.", 404);
    }
    return;
  }

  const store = getMemoryStore();
  const index = store.bookings.findIndex((b) => b.id === id);
  if (index === -1) throw new StoreError("Booking not found.", 404);
  store.bookings.splice(index, 1);
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const [cars, bookings] = await Promise.all([listCars(), listBookings()]);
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

export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser;
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const normalized = email.trim().toLowerCase();

  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .from("users")
      .select("*")
      .eq("email", normalized)
      .maybeSingle();
    if (error) throw new StoreError(error.message, 500);
    return data ? mapUserRow(data as UserRow) : null;
  }

  return (
    getMemoryStore().users.find((u) => u.email.toLowerCase() === normalized) ??
    null
  );
}

export async function findUserById(id: string): Promise<User | null> {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .from("users")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new StoreError(error.message, 500);
    return data ? mapUserRow(data as UserRow) : null;
  }

  return getMemoryStore().users.find((u) => u.id === id) ?? null;
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
}): Promise<PublicUser> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const user: User = {
    id: `user-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    email: normalizedEmail,
    role: input.role ?? "customer",
    passwordHash: input.passwordHash,
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .from("users")
      .insert({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        password_hash: user.passwordHash,
        created_at: user.createdAt,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new StoreError(
          "An account with this email already exists.",
          409,
        );
      }
      throw new StoreError(error.message, 500);
    }

    return toPublicUser(mapUserRow(data as UserRow));
  }

  const store = getMemoryStore();
  const existing = store.users.some(
    (u) => u.email.toLowerCase() === normalizedEmail,
  );
  if (existing) {
    throw new StoreError("An account with this email already exists.", 409);
  }

  store.users.push(user);
  return toPublicUser(user);
}
