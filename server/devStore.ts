/**
 * In-memory store for local development when no DATABASE_URL is configured.
 * All data is lost on server restart.
 */

import type {
  User,
  Loan,
  BorrowerProfile,
  SettlementRecommendation,
  NegotiationLetter,
  BorrowerGuidance,
  InsertLoan,
  InsertBorrowerProfile,
  InsertSettlementRecommendation,
  InsertNegotiationLetter,
  InsertBorrowerGuidance,
} from "../drizzle/schema";

const now = new Date();

export const DEV_USER: User = {
  id: 1,
  openId: "dev-user",
  name: "Dev User",
  email: "dev@localhost",
  loginMethod: "dev",
  role: "user",
  createdAt: now,
  updatedAt: now,
  lastSignedIn: now,
};

let loanIdSeq = 1;
let profileIdSeq = 1;
let settlementIdSeq = 1;
let letterIdSeq = 1;
let guidanceIdSeq = 1;

const loans: Loan[] = [];
const profiles: BorrowerProfile[] = [];
const settlements: SettlementRecommendation[] = [];
const letters: NegotiationLetter[] = [];
const guidance: BorrowerGuidance[] = [];

// ── Loans ──────────────────────────────────────────────────────────────────

export function devCreateLoan(userId: number, data: Omit<InsertLoan, "userId">) {
  const loan: Loan = {
    id: loanIdSeq++,
    userId,
    lenderName: data.lenderName!,
    loanType: data.loanType!,
    outstandingAmount: data.outstandingAmount!,
    emi: data.emi!,
    overdueAmount: data.overdueAmount ?? 0,
    overdueDuration: data.overdueDuration ?? 0,
    accountNumber: data.accountNumber ?? null,
    interestRate: data.interestRate ?? 0,
    remainingTenure: data.remainingTenure ?? 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  loans.push(loan);
  return loan;
}

export function devGetUserLoans(userId: number) {
  return loans.filter((l) => l.userId === userId);
}

export function devGetLoanById(loanId: number, userId: number) {
  return loans.filter((l) => l.id === loanId && l.userId === userId);
}

export function devUpdateLoan(loanId: number, userId: number, data: Partial<InsertLoan>) {
  const idx = loans.findIndex((l) => l.id === loanId && l.userId === userId);
  if (idx !== -1) {
    loans[idx] = { ...loans[idx], ...data, updatedAt: new Date() };
  }
  return loans[idx];
}

export function devDeleteLoan(loanId: number, userId: number) {
  const idx = loans.findIndex((l) => l.id === loanId && l.userId === userId);
  if (idx !== -1) loans.splice(idx, 1);
}

// ── Profile ────────────────────────────────────────────────────────────────

export function devGetBorrowerProfile(userId: number) {
  return profiles.find((p) => p.userId === userId) ?? null;
}

export function devUpsertBorrowerProfile(
  userId: number,
  data: Omit<InsertBorrowerProfile, "userId">
) {
  const existing = profiles.findIndex((p) => p.userId === userId);
  if (existing !== -1) {
    profiles[existing] = { ...profiles[existing], ...data, updatedAt: new Date() };
    return profiles[existing];
  }
  const profile: BorrowerProfile = {
    id: profileIdSeq++,
    userId,
    monthlyIncome: data.monthlyIncome!,
    monthlyExpenses: data.monthlyExpenses ?? 0,
    employmentStatus: data.employmentStatus ?? "employed",
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  profiles.push(profile);
  return profile;
}

// ── Settlement ─────────────────────────────────────────────────────────────

export function devCreateSettlementRecommendation(
  userId: number,
  data: Omit<InsertSettlementRecommendation, "userId">
) {
  const rec: SettlementRecommendation = {
    id: settlementIdSeq++,
    userId,
    loanId: data.loanId!,
    recommendedSettlementAmount: data.recommendedSettlementAmount!,
    settlementPercentage: data.settlementPercentage!,
    recommendationText: data.recommendationText!,
    debtStressLevel: data.debtStressLevel!,
    financialHealthScore: data.financialHealthScore!,
    monthlySurplus: data.monthlySurplus!,
    emiRatio: data.emiRatio!,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  settlements.push(rec);
  return rec;
}

export function devGetLatestSettlementRecommendation(loanId: number, userId: number) {
  const matching = settlements
    .filter((s) => s.loanId === loanId && s.userId === userId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return matching[0] ?? null;
}

// ── Negotiation Letters ────────────────────────────────────────────────────

export function devCreateNegotiationLetter(
  userId: number,
  data: Omit<InsertNegotiationLetter, "userId">
) {
  const letter: NegotiationLetter = {
    id: letterIdSeq++,
    userId,
    loanId: data.loanId!,
    lenderName: data.lenderName!,
    letterType: data.letterType!,
    letterContent: data.letterContent!,
    proposedAmount: data.proposedAmount!,
    proposedTimeline: data.proposedTimeline ?? null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  letters.push(letter);
  return letter;
}

export function devGetNegotiationLetters(userId: number, loanId?: number) {
  return letters
    .filter((l) => l.userId === userId && (loanId == null || l.loanId === loanId))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

// ── Notifications ──────────────────────────────────────────────────────────

export type AppNotification = {
  id: number;
  userId: number;
  type: "loan_added" | "settlement_generated" | "letter_generated" | "profile_updated" | "guidance_generated" | "emi_reminder" | "info";
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: Date;
};

let notificationIdSeq = 1;
const notifications: AppNotification[] = [];

export function devCreateNotification(
  userId: number,
  data: {
    type: AppNotification["type"];
    title: string;
    message: string;
    link?: string;
  }
) {
  const notification: AppNotification = {
    id: notificationIdSeq++,
    userId,
    type: data.type,
    title: data.title,
    message: data.message,
    link: data.link,
    read: false,
    createdAt: new Date(),
  };
  notifications.push(notification);
  return notification;
}

export function devGetUserNotifications(userId: number) {
  return notifications
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 20);
}

export function devGetUnreadCount(userId: number) {
  return notifications.filter((n) => n.userId === userId && !n.read).length;
}

export function devMarkNotificationRead(notificationId: number, userId: number) {
  const idx = notifications.findIndex((n) => n.id === notificationId && n.userId === userId);
  if (idx !== -1) {
    notifications[idx].read = true;
  }
}

export function devMarkAllNotificationsRead(userId: number) {
  notifications.forEach((n) => {
    if (n.userId === userId) n.read = true;
  });
}

// ── Guidance ───────────────────────────────────────────────────────────────

export function devCreateBorrowerGuidance(
  userId: number,
  data: Omit<InsertBorrowerGuidance, "userId">
) {
  const tip: BorrowerGuidance = {
    id: guidanceIdSeq++,
    userId,
    guidanceType: data.guidanceType!,
    guidanceText: data.guidanceText!,
    priority: data.priority ?? 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  guidance.push(tip);
  return tip;
}

export function devGetBorrowerGuidance(userId: number) {
  return guidance
    .filter((g) => g.userId === userId)
    .sort((a, b) => b.priority - a.priority || b.createdAt.getTime() - a.createdAt.getTime());
}
