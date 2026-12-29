import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { AGENCY_NAME } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: `${AGENCY_NAME} — Simple Car Rental Booking`,
  description:
    "Browse available vehicles, reserve online in seconds, and manage bookings and fleet from a single serverless Vercel-ready app.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
