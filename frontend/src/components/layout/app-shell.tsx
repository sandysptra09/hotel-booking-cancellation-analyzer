"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Clock,
  Database,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Percent,
} from "lucide-react";
import { FilterBar } from "@/components/layout/filter-bar";
import { AppLogo } from "@/components/shared/app-logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Ringkasan Dashboard", icon: LayoutDashboard },
  { href: "/probabilitas", label: "Analisis Probabilitas", icon: Percent },
  { href: "/uji-hipotesis", label: "Uji Hipotesis", icon: FlaskConical },
  { href: "/analisis-lead-time", label: "Analisis Lead Time", icon: Clock },
  { href: "/eksplorasi-dataset", label: "Eksplorasi Dataset", icon: Database },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigasi utama" className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:sticky md:top-0 md:h-screen md:w-64 md:flex-col md:overflow-y-auto md:border-r bg-card/50 shrink-0">
        <div className="p-5 space-y-1.5">
          <div className="flex items-center gap-2.5">
            <AppLogo size={32} className="shrink-0" />
            <span className="font-bold text-sm leading-tight">
              Hotel Booking Cancellation Analyzer
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Analisis Statistik Probabilitas &amp; Inferensial
          </p>
        </div>
        <Separator />
        <div className="p-3 flex-1">
          <NavLinks />
        </div>
        <Separator />
        <div className="p-4 text-xs text-muted-foreground space-y-1">
          <p className="font-medium text-foreground">Sumber Data Akademik</p>
          <p>Antonio et al. (2019), Data in Brief 22.</p>
          <p>Perhitungan terpusat di FastAPI.</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                className={buttonVariants({
                  variant: "outline",
                  size: "icon",
                  className: "md:hidden",
                })}
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-4 w-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-4">
                <SheetHeader className="pb-4">
                  <SheetTitle className="flex items-center gap-2 text-left text-sm">
                    <AppLogo size={26} className="shrink-0" />
                    <span>Hotel Booking Cancellation Analyzer</span>
                  </SheetTitle>
                </SheetHeader>
                <NavLinks onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>
            <span className="text-sm font-semibold md:hidden">
              Cancellation Analyzer
            </span>
            <span className="hidden md:inline text-xs text-muted-foreground">
              Analisis Pola Pembatalan Reservasi Hotel (α = 0,05 | Confidence Level 95%)
            </span>
          </div>
          <Badge variant="outline" className="text-xs">
            Target: is_canceled (0 / 1)
          </Badge>
        </header>

        <main className="flex-1 p-4 md:p-6 space-y-6 max-w-7xl w-full mx-auto">
          <FilterBar />
          {children}
        </main>
      </div>
    </div>
  );
}
