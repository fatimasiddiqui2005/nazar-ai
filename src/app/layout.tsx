import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nazar (نظر) — AI Civic Issue Reporting Portal",
  description:
    "Snap a street issue photo, analyze severity with Gemini AI, generate formal English & Urdu complaints, and dispatch to Pakistani civic authorities.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
          Nazar (نظر) Civic AI Reporter &bull; Citizen-to-Authority Rapid Response
        </footer>
      </body>
    </html>
  );
}
