export const CAR_CATEGORIES = [
  "Economy",
  "Sedan",
  "SUV",
  "Luxury",
  "Van",
] as const;

export type CarCategory = (typeof CAR_CATEGORIES)[number];

export const TRANSMISSIONS = ["Automatic", "Manual"] as const;
export type Transmission = (typeof TRANSMISSIONS)[number];

export const FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric"] as const;
export type FuelType = (typeof FUEL_TYPES)[number];

export const BOOKING_STATUSES = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface Car {
  id: string;
  name: string;
  brand: string;
  model: string;
  year: number;
  category: CarCategory;
  dailyRate: number;
  seats: number;
  transmission: Transmission;
  fuelType: FuelType;
  plateNumber: string;
  location: string;
  available: boolean;
  accentColor: string;
  features: string[];
  createdAt: string;
}

export interface Booking {
  id: string;
  carId: string;
  carName: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  pickupLocation: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  totalDays: number;
  dailyRate: number;
  totalPrice: number;
  status: BookingStatus;
  notes?: string;
  createdAt: string;
}

export const USER_ROLES = ["customer", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  createdAt: string;
}

export type PublicUser = Omit<User, "passwordHash">;

export interface DashboardStats {
  totalCars: number;
  availableCars: number;
  totalBookings: number;
  pendingBookings: number;
  confirmedRevenue: number;
}
