import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Minyan Blocking — Auto-Adjusting Davening Calendar Blocker",
  description:
    "Block off your Google, Apple, or Outlook calendar for davening with automatic zmanim, timezone, minhag, and shul RSS support.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
