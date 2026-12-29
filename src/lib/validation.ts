import { z } from "zod";
import {
  BOOKING_STATUSES,
  CAR_CATEGORIES,
  FUEL_TYPES,
  TRANSMISSIONS,
} from "./types";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value: string): boolean {
  if (!isoDateRegex.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

export function calculateRentalDays(startDate: string, endDate: string): number {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

export function datesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  // Half-open ranges [start, end) allow back-to-back same-day turnaround
  return aStart < bEnd && bStart < aEnd;
}

export const createCarSchema = z.object({
  brand: z.string().trim().min(1, "Brand is required").max(50),
  model: z.string().trim().min(1, "Model is required").max(60),
  year: z.coerce
    .number()
    .int()
    .min(1995)
    .max(new Date().getFullYear() + 1),
  category: z.enum(CAR_CATEGORIES),
  dailyRate: z.coerce.number().positive("Daily rate must be positive").max(10000),
  seats: z.coerce.number().int().min(2).max(15),
  transmission: z.enum(TRANSMISSIONS),
  fuelType: z.enum(FUEL_TYPES),
  plateNumber: z.string().trim().min(2, "Plate number is required").max(20),
  location: z.string().trim().min(2, "Location is required").max(80),
  available: z.boolean().optional().default(true),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .default("#2563eb"),
  features: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
});

export const updateCarSchema = createCarSchema.partial();

export const createBookingSchema = z
  .object({
    carId: z.string().trim().min(1, "Car ID is required"),
    customerName: z.string().trim().min(2, "Full name is required").max(100),
    customerEmail: z.string().trim().email("Valid email is required").max(120),
    customerPhone: z
      .string()
      .trim()
      .min(7, "Phone number is required")
      .max(25),
    pickupLocation: z.string().trim().min(2, "Pickup location is required").max(80),
    startDate: z.string().refine(isValidIsoDate, "Use YYYY-MM-DD format"),
    endDate: z.string().refine(isValidIsoDate, "Use YYYY-MM-DD format"),
    notes: z.string().trim().max(500).optional(),
  })
  .refine((data) => calculateRentalDays(data.startDate, data.endDate) >= 1, {
    message: "Return date must be at least 1 day after pickup date",
    path: ["endDate"],
  });

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name is required").max(80),
  email: z.string().trim().toLowerCase().email("Valid email is required").max(120),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required").max(120),
  password: z.string().min(1, "Password is required").max(128),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
});

export type CreateCarInput = z.infer<typeof createCarSchema>;
export type UpdateCarInput = z.infer<typeof updateCarSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
