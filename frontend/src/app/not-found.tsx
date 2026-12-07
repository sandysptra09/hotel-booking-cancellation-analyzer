import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Home, Lightbulb } from "lucide-react";
import { AppLogo } from "@/components/shared/app-logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Halaman Tidak Ditemukan",
  description:
    "Halaman yang Anda cari tidak tersedia pada Hotel Booking Cancellation Analyzer.",
};

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <Card className="w-full max-w-lg border-border/80">
        <CardContent className="flex flex-col items-center text-center p-8 space-y-5">
          <div className="flex flex-col items-center gap-3">
            <AppLogo size={64} className="h-16 w-16" />
            <Badge variant="secondary" className="gap-1.5 text-xs font-medium">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Error 404
            </Badge>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Halaman Tidak Ditemukan
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Maaf, alamat halaman yang Anda tuju tidak tersedia atau mungkin sudah
              dipindahkan. Silakan kembali ke halaman utama untuk melanjutkan analisis.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 w-full pt-1">
            <Link
              href="/"
              className={buttonVariants({
                variant: "default",
                size: "sm",
                className: "w-full sm:w-auto gap-2",
              })}
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Kembali ke Ringkasan
            </Link>
            <Link
              href="/insight"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "w-full sm:w-auto gap-2",
              })}
            >
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
              Buka Insight Utama
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
