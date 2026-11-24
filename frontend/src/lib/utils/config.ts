/**
 * Konfigurasi terpusat frontend dari environment variable.
 * Jangan menuliskan URL backend secara hardcode di komponen.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "http://localhost:8000";

export const API_V1_URL = `${API_BASE_URL}/api/v1`;
