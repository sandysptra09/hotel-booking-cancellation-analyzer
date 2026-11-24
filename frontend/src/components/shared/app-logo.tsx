import React from "react";

/**
 * Logo geometris minimalis untuk Hotel Booking Cancellation Analyzer.
 * Memadukan siluet gedung hotel dan indikator batang statistik (navy + emerald).
 */
export function AppLogo({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="40" height="40" rx="10" fill="#0F172A" />
      <path
        d="M9 30V13C9 11.8954 9.89543 11 11 11H21C22.1046 11 23 11.8954 23 13V30"
        stroke="#E2E8F0"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M7 30H33"
        stroke="#64748B"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="13" y="15" width="2.5" height="2.5" rx="0.5" fill="#94A3B8" />
      <rect x="17.5" y="15" width="2.5" height="2.5" rx="0.5" fill="#94A3B8" />
      <rect x="13" y="20" width="2.5" height="2.5" rx="0.5" fill="#94A3B8" />
      <rect x="17.5" y="20" width="2.5" height="2.5" rx="0.5" fill="#94A3B8" />
      <rect x="25" y="21" width="2.5" height="6" rx="1" fill="#34D399" />
      <rect x="29" y="15" width="2.5" height="12" rx="1" fill="#10B981" />
      <path
        d="M25.5 18L30.25 12.5"
        stroke="#6EE7B7"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
