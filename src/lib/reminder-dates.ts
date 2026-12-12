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


export function upcomingPiggyReminderDates(
  today: Date,
  frequency: "weekly" | "monthly",
  day: number,
  count = 12,
): string[] {
  if (!Number.isInteger(count) || count < 1 || count > 24) return [];
  const first = nextPiggyReminderDate(today, frequency, day);
  if (!first) return [];
  const date = new Date(first + "T00:00:00");
  const result: string[] = [];
  for (let index = 0; index < count; index += 1) {
    result.push(localDateKey(date));
    if (frequency === "weekly") date.setDate(date.getDate() + 7);
    else date.setMonth(date.getMonth() + 1);
  }
  return result;
}


export function upcomingMonthlyReminderDates(
  today: Date,
  day: number,
  targetAlreadyMet: boolean,
  count = 12,
): string[] {
  if (!Number.isInteger(day) || day < 1 || day > 28 || !Number.isInteger(count) || count < 1 || count > 24) {
    return [];
  }
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let firstDate = new Date(today.getFullYear(), today.getMonth(), day);
  if (targetAlreadyMet) {
    firstDate = new Date(today.getFullYear(), today.getMonth() + 1, day);
  } else if (firstDate.getTime() < todayStart.getTime()) {
    firstDate = todayStart;
  }
  const result: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const date = index === 0
      ? firstDate
      : new Date(firstDate.getFullYear(), firstDate.getMonth() + index, day);
    result.push(localDateKey(date));
  }
  return result;
}
