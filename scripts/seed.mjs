import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!url || !serviceRoleKey) {
  console.error(
    "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Set them in .env.local first.",
  );
  process.exit(1);
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64);
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

function addDaysFromToday(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function seed() {
  const now = new Date().toISOString();

  const users = [
    {
      id: "user-admin-1",
      name: "Agency Admin",
      email: "admin@ranacars.local",
      role: "admin",
      password_hash: hashPassword("admin1234"),
      created_at: now,
    },
    {
      id: "user-demo-1",
      name: "Demo Customer",
      email: "demo@ranacars.local",
      role: "customer",
      password_hash: hashPassword("demo1234"),
      created_at: now,
    },
  ];

  const cars = [
    {
      id: "car-corolla-2024",
      name: "Toyota Corolla LE",
      brand: "Toyota",
      model: "Corolla LE",
      year: 2024,
      category: "Sedan",
      daily_rate: 49,
      seats: 5,
      transmission: "Automatic",
      fuel_type: "Hybrid",
      plate_number: "RCR-1042",
      location: "Downtown Branch",
      available: true,
      accent_color: "#2563eb",
      features: ["Apple CarPlay", "Backup Camera", "Adaptive Cruise", "Bluetooth"],
      created_at: now,
    },
    {
      id: "car-rav4-2024",
      name: "Toyota RAV4 XLE",
      brand: "Toyota",
      model: "RAV4 XLE",
      year: 2024,
      category: "SUV",
      daily_rate: 78,
      seats: 5,
      transmission: "Automatic",
      fuel_type: "Petrol",
      plate_number: "RCR-2088",
      location: "Airport Terminal",
      available: true,
      accent_color: "#0f766e",
      features: ["AWD", "Roof Rack", "Lane Assist", "Dual-Zone AC"],
      created_at: now,
    },
    {
      id: "car-swift-2023",
      name: "Suzuki Swift GLX",
      brand: "Suzuki",
      model: "Swift GLX",
      year: 2023,
      category: "Economy",
      daily_rate: 35,
      seats: 5,
      transmission: "Manual",
      fuel_type: "Petrol",
      plate_number: "RCR-3115",
      location: "Downtown Branch",
      available: true,
      accent_color: "#d97706",
      features: ["Fuel Efficient", "Compact Parking", "USB-C", "Keyless Entry"],
      created_at: now,
    },
    {
      id: "car-model3-2025",
      name: "Tesla Model 3",
      brand: "Tesla",
      model: "Model 3",
      year: 2025,
      category: "Luxury",
      daily_rate: 115,
      seats: 5,
      transmission: "Automatic",
      fuel_type: "Electric",
      plate_number: "RCR-4001",
      location: "Airport Terminal",
      available: true,
      accent_color: "#4f46e5",
      features: ["330mi Range", "Autopilot", "Glass Roof", "Supercharging"],
      created_at: now,
    },
    {
      id: "car-bmw3-2024",
      name: "BMW 330i Sport",
      brand: "BMW",
      model: "330i Sport",
      year: 2024,
      category: "Luxury",
      daily_rate: 129,
      seats: 5,
      transmission: "Automatic",
      fuel_type: "Petrol",
      plate_number: "RCR-5520",
      location: "City Center Hub",
      available: true,
      accent_color: "#1e293b",
      features: ["Leather Seats", "Sunroof", "Heads-Up Display", "Premium Audio"],
      created_at: now,
    },
    {
      id: "car-sienna-2024",
      name: "Toyota Sienna XSE",
      brand: "Toyota",
      model: "Sienna XSE",
      year: 2024,
      category: "Van",
      daily_rate: 96,
      seats: 8,
      transmission: "Automatic",
      fuel_type: "Hybrid",
      plate_number: "RCR-6703",
      location: "Airport Terminal",
      available: true,
      accent_color: "#475569",
      features: ["8 Seats", "Power Sliding Doors", "Large Cargo", "Tri-Zone AC"],
      created_at: now,
    },
  ];

  const bookings = [
    {
      id: "bk-sample-1",
      car_id: "car-rav4-2024",
      car_name: "Toyota RAV4 XLE",
      customer_name: "Aarav Patel",
      customer_email: "aarav@example.com",
      customer_phone: "+1-555-0142",
      pickup_location: "Airport Terminal",
      start_date: addDaysFromToday(2),
      end_date: addDaysFromToday(5),
      total_days: 3,
      daily_rate: 78,
      total_price: 234,
      status: "confirmed",
      notes: "Flight arrives at 10:30 AM.",
      created_at: now,
    },
    {
      id: "bk-sample-2",
      car_id: "car-corolla-2024",
      car_name: "Toyota Corolla LE",
      customer_name: "Maya Lin",
      customer_email: "maya@example.com",
      customer_phone: "+1-555-0198",
      pickup_location: "Downtown Branch",
      start_date: addDaysFromToday(7),
      end_date: addDaysFromToday(10),
      total_days: 3,
      daily_rate: 49,
      total_price: 147,
      status: "pending",
      notes: null,
      created_at: now,
    },
  ];

  const { error: usersErr } = await supabase
    .from("users")
    .upsert(users, { onConflict: "id", ignoreDuplicates: true });
  if (usersErr) throw usersErr;

  const { error: carsErr } = await supabase
    .from("cars")
    .upsert(cars, { onConflict: "id", ignoreDuplicates: true });
  if (carsErr) throw carsErr;

  const { error: bookingsErr } = await supabase
    .from("bookings")
    .upsert(bookings, { onConflict: "id", ignoreDuplicates: true });
  if (bookingsErr) throw bookingsErr;

  console.log(
    `Seeded Supabase successfully (${users.length} users, ${cars.length} cars, ${bookings.length} bookings; existing rows skipped).`,
  );
}

seed().catch((err) => {
  console.error("Seed failed:", err.message || err);
  process.exit(1);
});
