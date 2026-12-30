export type FutureIncomeValidationInput = {
  target: number | null;
  annualRate: number | null;
  startingCapital: number | null;
  monthlySaving: number | null;
  annualIncrease: number | null;
  years: number;
};

/**
 * An empty starting-capital field intentionally means zero. This lets users
 * clear the prefilled balance and model a plan from scratch.
 */
export function parseStartingCapital(input: string): number | null {
  if (input.trim() === "") return 0;
  const trimmed = input.trim().replace(/\s/g, "").replace(/đ|vnd/gi, "");
  const digits = trimmed.replace(/\./g, "").replace(/,/g, "");
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  return Number.isFinite(value) && value >= 0 && value <= 1_000_000_000_000_000 ? value : null;
}

export function validateFutureIncomeInput(input: FutureIncomeValidationInput): string | null {
  if (input.target === null || !Number.isFinite(input.target) || input.target <= 0) {
    return "Mục tiêu thu nhập mỗi tháng phải lớn hơn 0.";
  }
  if (input.annualRate === null || !Number.isFinite(input.annualRate) || input.annualRate < 0.01 || input.annualRate > 30) {
    return "Lãi suất phải từ 0,01 đến 30%/năm.";
  }
  if (input.startingCapital === null || !Number.isFinite(input.startingCapital) || input.startingCapital < 0) {
    return "Số vốn tích lũy phải là số hợp lệ và không âm.";
  }
  if (input.monthlySaving === null || !Number.isFinite(input.monthlySaving) || input.monthlySaving < 0) {
    return "Tiền tích lũy mỗi tháng phải là số hợp lệ và không âm.";
  }
  if (input.annualIncrease === null || !Number.isFinite(input.annualIncrease) || input.annualIncrease < 0 || input.annualIncrease > 30) {
    return "Mức tăng tiền tích lũy mỗi năm phải từ 0 đến 30%.";
  }
  if (!Number.isInteger(input.years) || input.years < 1 || input.years > 50) {
    return "Thời gian lập kế hoạch phải từ 1 đến 50 năm.";
  }
  return null;
}
