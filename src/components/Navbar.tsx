"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Eye, UserCheck } from "lucide-react";

export function Navbar() {
  const pathname = usePathname();
  const isOrganization = pathname?.startsWith("/organization");

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm transition-transform group-hover:scale-105">
            <Eye className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                Nazar
              </span>
              <span
                dir="rtl"
                className="font-urdu text-base font-bold text-emerald-700 leading-none"
              >
                نظر
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500">
              AI Civic Issue Reporter &bull; Pakistan
            </p>
          </div>
        </Link>

        <nav
          aria-label="Portal Switcher"
          className="flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200/80"
        >
          <Link
            href="/"
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
              !isOrganization
                ? "bg-white text-emerald-800 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <UserCheck className="h-4 w-4" />
            <span>Citizen Portal</span>
          </Link>
          <Link
            href="/organization"
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
              isOrganization
                ? "bg-white text-emerald-800 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>Organization Portal</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
