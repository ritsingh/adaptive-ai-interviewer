import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NavGurukul AI Interviewer",
  description: "Production fullstack AI interviewer for project presentations",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
