import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Leak Audit",
  description: "Credential leak search and audit platform",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
