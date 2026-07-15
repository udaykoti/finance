import { describe, expect, it } from "vitest";
import {
  calculateAllMetrics,
  calculateEMIRatio,
  calculateFinancialHealthScore,
  calculateMonthlySurplus,
  calculateSettlementAmount,
  calculateSettlementPercentage,
  determineDebtStressLevel,
} from "./financialMetrics";

describe("Financial Metrics Calculations", () => {
  describe("calculateMonthlySurplus", () => {
    it("should calculate positive surplus correctly", () => {
      const surplus = calculateMonthlySurplus(500000, 150000, 100000);
      expect(surplus).toBe(250000);
    });

    it("should calculate negative surplus correctly", () => {
      const surplus = calculateMonthlySurplus(300000, 200000, 100000);
      expect(surplus).toBe(0);
    });

    it("should handle zero expenses", () => {
      const surplus = calculateMonthlySurplus(500000, 150000, 0);
      expect(surplus).toBe(350000);
    });
  });

  describe("calculateEMIRatio", () => {
    it("should calculate EMI ratio correctly", () => {
      const ratio = calculateEMIRatio(500000, 150000);
      expect(ratio).toBe(3000); // 30%
    });

    it("should return 0 for zero income", () => {
      const ratio = calculateEMIRatio(0, 150000);
      expect(ratio).toBe(0);
    });

    it("should handle high EMI ratio", () => {
      const ratio = calculateEMIRatio(200000, 150000);
      expect(ratio).toBe(7500); // 75%
    });
  });

  describe("determineDebtStressLevel", () => {
    it("should return 'low' for healthy metrics", () => {
      const level = determineDebtStressLevel(2000, 300000, 1000000, 500000);
      expect(level).toBe("low");
    });

    it("should return 'moderate' for moderate EMI", () => {
      const level = determineDebtStressLevel(3800, 100000, 1000000, 500000);
      expect(level).toBe("moderate");
    });

    it("should return 'high' for high EMI", () => {
      const level = determineDebtStressLevel(5000, 50000, 2000000, 500000);
      expect(level).toBe("high");
    });

    it("should return 'critical' for very high EMI", () => {
      const level = determineDebtStressLevel(6500, -50000, 3000000, 500000);
      expect(level).toBe("critical");
    });

    it("should return 'critical' for negative surplus with high debt", () => {
      const level = determineDebtStressLevel(4500, -100000, 2000000, 500000);
      expect(level).toBe("critical");
    });
  });

  describe("calculateFinancialHealthScore", () => {
    it("should return high score for healthy metrics", () => {
      const score = calculateFinancialHealthScore(2000, 300000, "low");
      expect(score).toBeGreaterThan(75);
    });

    it("should return low score for critical stress", () => {
      const score = calculateFinancialHealthScore(6500, -50000, "critical");
      expect(score).toBeLessThan(50);
    });

    it("should be between 0 and 100", () => {
      const score = calculateFinancialHealthScore(8000, -100000, "critical");
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });
  });

  describe("calculateSettlementPercentage", () => {
    it("should return settlement percentage in valid range", () => {
      const percentage = calculateSettlementPercentage(3000, 200000, "low", 1000000, 100000);
      expect(percentage).toBeGreaterThanOrEqual(4000);
      expect(percentage).toBeLessThanOrEqual(9000);
    });

    it("should reduce settlement percentage for critical stress", () => {
      const criticalPercentage = calculateSettlementPercentage(
        6500,
        -50000,
        "critical",
        1000000,
        200000
      );
      const normalPercentage = calculateSettlementPercentage(2000, 300000, "low", 1000000, 50000);
      expect(criticalPercentage).toBeLessThanOrEqual(normalPercentage);
    });

    it("should account for high overdue amount", () => {
      const percentage = calculateSettlementPercentage(3000, 200000, "low", 1000000, 300000);
      expect(percentage).toBeGreaterThanOrEqual(4000);
      expect(percentage).toBeLessThanOrEqual(9000);
    });
  });

  describe("calculateSettlementAmount", () => {
    it("should calculate settlement amount correctly", () => {
      const amount = calculateSettlementAmount(1000000, 7000);
      expect(amount).toBe(700000);
    });

    it("should round correctly", () => {
      const amount = calculateSettlementAmount(1000000, 6550);
      expect(typeof amount).toBe("number");
      expect(amount).toBeGreaterThan(0);
    });
  });

  describe("calculateAllMetrics", () => {
    it("should calculate all metrics for a typical borrower", () => {
      const metrics = calculateAllMetrics({
        monthlyIncome: 500000,
        totalMonthlyEMI: 150000,
        totalOutstandingAmount: 1000000,
        totalOverdueAmount: 100000,
        monthlyExpenses: 100000,
      });

      expect(metrics.monthlySurplus).toBe(250000);
      expect(metrics.emiRatio).toBe(3000);
      expect(metrics.debtStressLevel).toBe("low");
      expect(metrics.financialHealthScore).toBeGreaterThan(65);
      expect(metrics.settlementPercentage).toBeGreaterThanOrEqual(4000);
      expect(metrics.settlementPercentage).toBeLessThanOrEqual(9000);
      expect(metrics.recommendedSettlementAmount).toBeGreaterThan(0);
    });

    it("should calculate metrics for a stressed borrower", () => {
      const metrics = calculateAllMetrics({
        monthlyIncome: 300000,
        totalMonthlyEMI: 150000,
        totalOutstandingAmount: 1500000,
        totalOverdueAmount: 300000,
        monthlyExpenses: 100000,
      });

      expect(metrics.monthlySurplus).toBe(50000);
      expect(metrics.emiRatio).toBe(5000);
      expect(metrics.debtStressLevel).toBe("high");
      expect(metrics.financialHealthScore).toBeLessThan(70);
      expect(metrics.settlementPercentage).toBeLessThan(7000);
    });

    it("should calculate metrics for a critically stressed borrower", () => {
      const metrics = calculateAllMetrics({
        monthlyIncome: 200000,
        totalMonthlyEMI: 150000,
        totalOutstandingAmount: 2000000,
        totalOverdueAmount: 500000,
        monthlyExpenses: 100000,
      });

      expect(metrics.monthlySurplus).toBeLessThan(0);
      expect(metrics.emiRatio).toBeGreaterThan(7000);
      expect(metrics.debtStressLevel).toBe("critical");
      expect(metrics.financialHealthScore).toBeLessThan(60);
      expect(metrics.settlementPercentage).toBeLessThan(6500);
    });
  });
});
