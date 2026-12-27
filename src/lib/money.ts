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

/** Tiền Việt: 2.000.000, 2000000, 11k, 50k, 1m hoặc 1,5m. */
export function parseVnd(input: string): number | null {
  const trimmed = input.trim().replace(/\s/g, "").replace(/đ|vnd/gi, "").toLowerCase();
  if (!trimmed) return null;

  const shorthand = /^([0-9]+(?:[.,][0-9]+)?)(k|m)$/.exec(trimmed);
  let value: number;
  if (shorthand) {
    const quantity = Number(shorthand[1].replace(",", "."));
    value = quantity * (shorthand[2] === "k" ? 1_000 : 1_000_000);
  } else {
    const digits = trimmed.replace(/[.,]/g, "");
    if (!/^\d+$/.test(digits)) return null;
    value = Number(digits);
  }

  if (!Number.isSafeInteger(value) || value < 0 || value > 1_000_000_000_000_000) return null;
  return value;
}

/** Chuẩn hóa nội dung ô nhập tiền thành nhóm hàng nghìn theo kiểu Việt Nam. */
export function formatVndInput(input: string): string {
  const value = parseVnd(input);
  return value === null ? input : new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 }).format(value);
}

/** Lãi suất %/năm. Dấu phẩy hoặc chấm đều được. */
export function parsePercent(input: string): number | null {
  const trimmed = input.trim().replace("%", "").replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0 || value > 30) return null;
  return value;
}
