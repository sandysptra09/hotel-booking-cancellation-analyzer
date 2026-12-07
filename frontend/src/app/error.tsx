"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ErrorWithDigest extends Error {
  digest?: string;
}

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error
      ? (error as ErrorWithDigest).digest
      : undefined;

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <Card className="w-full max-w-lg border-border/80">
        <CardContent className="flex flex-col items-center text-center p-8 space-y-5">
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </div>
            <Badge variant="outline" className="text-xs font-medium text-destructive border-destructive/30">
              Terjadi Gangguan
            </Badge>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Terjadi Kesalahan pada Halaman
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Aplikasi mengalami kendala tak terduga saat memuat halaman ini. Silakan
              coba muat ulang atau kembali ke Ringkasan Dashboard.
            </p>
            {digest && (
              <p className="text-xs font-mono text-muted-foreground pt-1">
                Kode referensi: {digest}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 w-full pt-1">
            <Button
              type="button"
              size="sm"
              onClick={() => retry()}
              className="w-full sm:w-auto gap-2"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Coba Lagi
            </Button>
            <Link
              href="/"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "w-full sm:w-auto gap-2",
              })}
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Kembali ke Ringkasan
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
