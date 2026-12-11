export function localDateKey(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function nextPiggyReminderDate(
  today: Date,
  frequency: "weekly" | "monthly",
  day: number,
): string | null {
  if (!Number.isInteger(day)) return null;
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (frequency === "weekly") {
    if (day < 0 || day > 6) return null;
    date.setDate(date.getDate() + ((day - date.getDay() + 7) % 7));
    return localDateKey(date);
  }
  if (day < 1 || day > 28) return null;
  date.setDate(day);
  if (date.getTime() < new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) {
    date.setMonth(date.getMonth() + 1);
  }
  return localDateKey(date);
}
