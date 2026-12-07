"use client";

import React, { useEffect } from "react";

interface ErrorWithDigest extends Error {
  digest?: string;
}

export default function GlobalError({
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
    <html lang="id">
      <body className="min-h-screen bg-background text-foreground flex items-center justify-center p-6 font-sans antialiased">
        <div className="w-full max-w-md rounded-xl border bg-card p-8 text-center shadow-xs space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600 font-bold text-lg">
            !
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold tracking-tight">
              Terjadi Kesalahan Sistem
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Aplikasi mengalami gangguan tak terduga. Silakan muat ulang halaman untuk
              melanjutkan.
            </p>
            {digest && (
              <p className="text-xs font-mono text-muted-foreground pt-1">
                Kode referensi: {digest}
              </p>
            )}
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => retry()}
              className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
