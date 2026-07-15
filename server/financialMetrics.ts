/**
 * Financial Metrics Calculation Engine
 * Calculates all financial health indicators from borrower's loan and income data
 */

export interface FinancialMetricsInput {
  monthlyIncome: number; // in paise
  totalMonthlyEMI: number; // in paise
  totalOutstandingAmount: number; // in paise
  totalOverdueAmount: number; // in paise
  monthlyExpenses: number; // in paise (optional, default 0)
}

export interface FinancialMetrics {
  monthlySurplus: number; // in paise (can be negative)
  emiRatio: number; // percentage * 100 (e.g., 5000 = 50%)
  debtStressLevel: "low" | "moderate" | "high" | "critical";
  financialHealthScore: number; // 0-100
  settlementPercentage: number; // percentage * 100 (e.g., 6500 = 65%)
  recommendedSettlementAmount: number; // in paise
}

/**
 * Calculate monthly surplus (income - EMI - expenses)
 */
export function calculateMonthlySurplus(
  monthlyIncome: number,
  totalMonthlyEMI: number,
  monthlyExpenses: number = 0
): number {
  return monthlyIncome - totalMonthlyEMI - monthlyExpenses;
}

/**
 * Calculate EMI to Income Ratio (percentage)
 * Returns percentage * 100 (e.g., 5000 = 50%)
 */
export function calculateEMIRatio(monthlyIncome: number, totalMonthlyEMI: number): number {
  if (monthlyIncome === 0) return 0;
  return Math.round((totalMonthlyEMI / monthlyIncome) * 10000);
}

/**
 * Determine debt stress level based on EMI ratio and surplus
 */
export function determineDebtStressLevel(
  emiRatio: number,
  monthlySurplus: number,
  totalOutstandingAmount: number,
  monthlyIncome: number
): "low" | "moderate" | "high" | "critical" {
  const emiPercentage = emiRatio / 100;
  const debtToIncomeRatio = (totalOutstandingAmount / monthlyIncome) * 100;

  if (emiPercentage > 60 || (monthlySurplus < 0 && debtToIncomeRatio > 300)) {
    return "critical";
  }

  if (emiPercentage > 45 || monthlySurplus < 0) {
    return "high";
  }

  if (emiPercentage > 35) {
    return "moderate";
  }

  return "low";
}

/**
 * Calculate financial health score (0-100)
 */
export function calculateFinancialHealthScore(
  emiRatio: number,
  monthlySurplus: number,
  debtStressLevel: string
): number {
  let score = 100;

  const emiPercentage = emiRatio / 100;
  if (emiPercentage > 50) score -= 40;
  else if (emiPercentage > 40) score -= 30;
  else if (emiPercentage > 30) score -= 20;
  else if (emiPercentage > 20) score -= 10;

  if (monthlySurplus < 0) score -= 20;
  else if (monthlySurplus < 5000) score -= 10;

  if (debtStressLevel === "critical") score -= 15;
  else if (debtStressLevel === "high") score -= 10;
  else if (debtStressLevel === "moderate") score -= 5;

  return Math.max(0, Math.min(100, score));
}

/**
 * Calculate recommended settlement percentage
 */
export function calculateSettlementPercentage(
  emiRatio: number,
  monthlySurplus: number,
  debtStressLevel: string,
  totalOutstandingAmount: number,
  totalOverdueAmount: number
): number {
  const emiPercentage = emiRatio / 100;

  let settlementPercentage = 75;

  if (emiPercentage > 50) settlementPercentage = 60;
  else if (emiPercentage > 40) settlementPercentage = 65;
  else if (emiPercentage > 30) settlementPercentage = 70;

  if (monthlySurplus < 0) settlementPercentage -= 10;
  else if (monthlySurplus < 10000) settlementPercentage -= 5;

  if (debtStressLevel === "critical") settlementPercentage -= 15;
  else if (debtStressLevel === "high") settlementPercentage -= 10;

  const overdueRatio = (totalOverdueAmount / totalOutstandingAmount) * 100;
  if (overdueRatio > 20) settlementPercentage -= 5;

  return Math.max(4000, Math.min(9000, settlementPercentage * 100));
}

/**
 * Calculate recommended settlement amount
 */
export function calculateSettlementAmount(
  totalOutstandingAmount: number,
  settlementPercentage: number
): number {
  return Math.round((totalOutstandingAmount * settlementPercentage) / 10000);
}

/**
 * Main function to calculate all financial metrics
 */
export function calculateAllMetrics(input: FinancialMetricsInput): FinancialMetrics {
  const monthlySurplus = calculateMonthlySurplus(
    input.monthlyIncome,
    input.totalMonthlyEMI,
    input.monthlyExpenses
  );

  const emiRatio = calculateEMIRatio(input.monthlyIncome, input.totalMonthlyEMI);

  const debtStressLevel = determineDebtStressLevel(
    emiRatio,
    monthlySurplus,
    input.totalOutstandingAmount,
    input.monthlyIncome
  );

  const financialHealthScore = calculateFinancialHealthScore(
    emiRatio,
    monthlySurplus,
    debtStressLevel
  );

  const settlementPercentage = calculateSettlementPercentage(
    emiRatio,
    monthlySurplus,
    debtStressLevel,
    input.totalOutstandingAmount,
    input.totalOverdueAmount
  );

  const recommendedSettlementAmount = calculateSettlementAmount(
    input.totalOutstandingAmount,
    settlementPercentage
  );

  return {
    monthlySurplus,
    emiRatio,
    debtStressLevel,
    financialHealthScore,
    settlementPercentage,
    recommendedSettlementAmount,
  };
}
