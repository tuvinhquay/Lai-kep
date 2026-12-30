export type CompoundingFrequency = "monthly" | "daily" | "hourly";

export type CompoundInterestInput = {
  principal: number;
  monthlyContribution: number;
  annualRatePercent: number;
  months: number;
  frequency: CompoundingFrequency;
};

export type CompoundInterestResult = {
  principalPaid: number;
  interestEarned: number;
  futureValue: number;
  totalContributions: number;
};

const PERIODS_PER_YEAR: Record<CompoundingFrequency, number> = {
  monthly: 12,
  daily: 365,
  hourly: 365 * 24,
};

/**
 * Annual nominal rate, compounded at the selected frequency.
 * Monthly contributions are added at each month-end (ordinary annuity).
 */
export function calculateCompoundInterest(input: CompoundInterestInput): CompoundInterestResult {
  const { principal, monthlyContribution, annualRatePercent, months, frequency } = input;
  if (![principal, monthlyContribution, annualRatePercent, months].every(Number.isFinite)) {
    throw new Error("Các thông số phải là số hợp lệ.");
  }
  if (principal < 0 || monthlyContribution < 0 || annualRatePercent < 0 || !Number.isInteger(months) || months < 1 || months > 1200) {
    throw new Error("Kiểm tra số tiền, lãi suất và thời hạn (1–1200 tháng).");
  }
  if (!(frequency in PERIODS_PER_YEAR)) throw new Error("Chu kỳ ghép lãi không hợp lệ.");
  const periodsPerYear = PERIODS_PER_YEAR[frequency];
  const periodRate = annualRatePercent / 100 / periodsPerYear;
  const initialPeriods = Math.round((months / 12) * periodsPerYear);
  const growth = (periods: number) => Math.pow(1 + periodRate, periods);

  let futureValue = principal * growth(initialPeriods);
  for (let month = 1; month <= months; month += 1) {
    const remainingMonths = months - month;
    const remainingPeriods = Math.round((remainingMonths / 12) * periodsPerYear);
    futureValue += monthlyContribution * growth(remainingPeriods);
  }

  const principalPaid = principal + monthlyContribution * months;
  return {
    principalPaid,
    interestEarned: futureValue - principalPaid,
    futureValue,
    totalContributions: monthlyContribution * months,
  };
}
