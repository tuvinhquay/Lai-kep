import { format } from "date-fns";
import { vi } from "date-fns/locale";

const vnd = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const percent = new Intl.NumberFormat("vi-VN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatVnd(value: number): string {
  return vnd.format(Math.round(value));
}

export function formatPercent(value: number): string {
  return `${percent.format(value)}%/năm`;
}

export function formatVietnameseDate(date: Date): string {
  const raw = format(date, "EEEE, d 'tháng' M 'năm' yyyy", { locale: vi });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function formatDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDay(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Tiền Việt: 2.000.000, 2,000,000 hoặc 2000000. */
export function parseVnd(input: string): number | null {
  const trimmed = input.trim().replace(/\s/g, "").replace(/đ|vnd/gi, "");
  if (!trimmed) return null;
  const digits = trimmed.replace(/\./g, "").replace(/,/g, "");
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  if (!Number.isFinite(value) || value < 0 || value > 1_000_000_000_000_000) return null;
  return value;
}

/** Lãi suất %/năm. Dấu phẩy hoặc chấm đều được. */
export function parsePercent(input: string): number | null {
  const trimmed = input.trim().replace("%", "").replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0 || value > 30) return null;
  return value;
}
