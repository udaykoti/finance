import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Loan accounts table - stores individual loan details for each borrower
 */
export const loans = mysqlTable("loans", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  lenderName: varchar("lenderName", { length: 255 }).notNull(),
  loanType: varchar("loanType", { length: 100 }).notNull(), // e.g., "Personal Loan", "Home Loan", "Auto Loan"
  outstandingAmount: int("outstandingAmount").notNull(), // in paise (smallest currency unit)
  emi: int("emi").notNull(), // monthly EMI in paise
  overdueAmount: int("overdueAmount").default(0).notNull(), // overdue amount in paise
  overdueDuration: int("overdueDuration").default(0).notNull(), // overdue duration in months
  accountNumber: varchar("accountNumber", { length: 100 }),
  interestRate: int("interestRate").default(0).notNull(), // interest rate in basis points (e.g., 1200 = 12%)
  remainingTenure: int("remainingTenure").default(0).notNull(), // remaining tenure in months
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Loan = typeof loans.$inferSelect;
export type InsertLoan = typeof loans.$inferInsert;

/**
 * Borrower financial profile - stores monthly income and other financial data
 */
export const borrowerProfile = mysqlTable("borrowerProfile", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  monthlyIncome: int("monthlyIncome").notNull(), // in paise
  monthlyExpenses: int("monthlyExpenses").default(0).notNull(), // in paise
  employmentStatus: varchar("employmentStatus", { length: 50 }).default("employed").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BorrowerProfile = typeof borrowerProfile.$inferSelect;
export type InsertBorrowerProfile = typeof borrowerProfile.$inferInsert;

/**
 * Settlement recommendations - stores AI-generated settlement strategies
 */
export const settlementRecommendations = mysqlTable("settlementRecommendations", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  loanId: int("loanId").notNull().references(() => loans.id, { onDelete: "cascade" }),
  recommendedSettlementAmount: int("recommendedSettlementAmount").notNull(), // in paise
  settlementPercentage: int("settlementPercentage").notNull(), // percentage * 100 (e.g., 6500 = 65%)
  recommendationText: text("recommendationText").notNull(),
  debtStressLevel: varchar("debtStressLevel", { length: 50 }).notNull(), // "low", "moderate", "high", "critical"
  financialHealthScore: int("financialHealthScore").notNull(), // 0-100
  monthlySurplus: int("monthlySurplus").notNull(), // in paise (can be negative)
  emiRatio: int("emiRatio").notNull(), // percentage * 100 (e.g., 5000 = 50%)
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SettlementRecommendation = typeof settlementRecommendations.$inferSelect;
export type InsertSettlementRecommendation = typeof settlementRecommendations.$inferInsert;

/**
 * Negotiation letters - stores AI-generated negotiation letters and emails
 */
export const negotiationLetters = mysqlTable("negotiationLetters", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  loanId: int("loanId").notNull().references(() => loans.id, { onDelete: "cascade" }),
  lenderName: varchar("lenderName", { length: 255 }).notNull(),
  letterType: varchar("letterType", { length: 50 }).notNull(), // "settlement_request", "negotiation_email", "hardship_letter"
  letterContent: text("letterContent").notNull(),
  proposedAmount: int("proposedAmount").notNull(), // in paise
  proposedTimeline: varchar("proposedTimeline", { length: 100 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type NegotiationLetter = typeof negotiationLetters.$inferSelect;
export type InsertNegotiationLetter = typeof negotiationLetters.$inferInsert;

/**
 * Borrower guidance - stores AI-generated tips and advice
 */
export const borrowerGuidance = mysqlTable("borrowerGuidance", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  guidanceType: varchar("guidanceType", { length: 50 }).notNull(), // "tip", "warning", "recommendation"
  guidanceText: text("guidanceText").notNull(),
  priority: int("priority").default(0).notNull(), // higher = more important
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BorrowerGuidance = typeof borrowerGuidance.$inferSelect;
export type InsertBorrowerGuidance = typeof borrowerGuidance.$inferInsert;