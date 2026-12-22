import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zman Block — Automatic Davening Calendar Blocker",
  description:
    "Zman Block keeps your davening times free on your work calendar automatically. Connect Google, Outlook, or Apple Calendar and stay marked busy as sunset changes.",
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
