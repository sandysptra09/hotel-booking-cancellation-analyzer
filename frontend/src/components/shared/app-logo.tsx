import React from "react";
import { cn } from "@/lib/utils";

/**
 * Logo resmi Hotel Booking Cancellation Analyzer.
 */
export function AppLogo({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo.png"
      alt=""
      width={size}
      height={size}
      aria-hidden="true"
      className={cn(
        "rounded-[22%] ring-1 ring-border/80 shadow-xs object-contain bg-white",
        className
      )}
    />
  );
}
