import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  loans,
  InsertLoan,
  borrowerProfile,
  InsertBorrowerProfile,
  settlementRecommendations,
  InsertSettlementRecommendation,
  negotiationLetters,
  InsertNegotiationLetter,
  borrowerGuidance,
  InsertBorrowerGuidance,
} from "../drizzle/schema";
import { ENV } from './_core/env';
import * as dev from './devStore';

const isDevMode = !process.env.DATABASE_URL && process.env.NODE_ENV !== "production";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * Loan Management Queries
 */
export async function createLoan(userId: number, loanData: InsertLoan) {
  if (isDevMode) return dev.devCreateLoan(userId, loanData);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(loans).values({ ...loanData, userId });
  return result;
}

export async function getUserLoans(userId: number) {
  if (isDevMode) return dev.devGetUserLoans(userId);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(loans).where(eq(loans.userId, userId));
}

export async function getLoanById(loanId: number, userId: number) {
  if (isDevMode) return dev.devGetLoanById(loanId, userId);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db
    .select()
    .from(loans)
    .where(and(eq(loans.id, loanId), eq(loans.userId, userId)))
    .limit(1);
}

export async function updateLoan(loanId: number, userId: number, loanData: Partial<InsertLoan>) {
  if (isDevMode) return dev.devUpdateLoan(loanId, userId, loanData);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db
    .update(loans)
    .set(loanData)
    .where(and(eq(loans.id, loanId), eq(loans.userId, userId)));
}

export async function deleteLoan(loanId: number, userId: number) {
  if (isDevMode) { dev.devDeleteLoan(loanId, userId); return; }
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db
    .delete(loans)
    .where(and(eq(loans.id, loanId), eq(loans.userId, userId)));
}

/**
 * Borrower Profile Queries
 */
export async function getBorrowerProfile(userId: number) {
  if (isDevMode) return dev.devGetBorrowerProfile(userId);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db
    .select()
    .from(borrowerProfile)
    .where(eq(borrowerProfile.userId, userId))
    .limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function upsertBorrowerProfile(
  userId: number,
  profileData: Omit<InsertBorrowerProfile, "userId">
) {
  if (isDevMode) return dev.devUpsertBorrowerProfile(userId, profileData);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const existing = await getBorrowerProfile(userId);
  if (existing) {
    return db
      .update(borrowerProfile)
      .set(profileData)
      .where(eq(borrowerProfile.userId, userId));
  } else {
    return db.insert(borrowerProfile).values({ ...profileData, userId });
  }
}

/**
 * Settlement Recommendation Queries
 */
export async function createSettlementRecommendation(
  userId: number,
  recommendationData: InsertSettlementRecommendation
) {
  if (isDevMode) return dev.devCreateSettlementRecommendation(userId, recommendationData);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(settlementRecommendations).values({ ...recommendationData, userId });
}

export async function getLatestSettlementRecommendation(loanId: number, userId: number) {
  if (isDevMode) return dev.devGetLatestSettlementRecommendation(loanId, userId);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db
    .select()
    .from(settlementRecommendations)
    .where(and(eq(settlementRecommendations.loanId, loanId), eq(settlementRecommendations.userId, userId)))
    .orderBy(desc(settlementRecommendations.createdAt))
    .limit(1);
  return result.length > 0 ? result[0] : null;
}

/**
 * Negotiation Letter Queries
 */
export async function createNegotiationLetter(
  userId: number,
  letterData: InsertNegotiationLetter
) {
  if (isDevMode) return dev.devCreateNegotiationLetter(userId, letterData);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(negotiationLetters).values({ ...letterData, userId });
}

export async function getNegotiationLetters(userId: number, loanId?: number) {
  if (isDevMode) return dev.devGetNegotiationLetters(userId, loanId);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const whereConditions = loanId
    ? and(eq(negotiationLetters.userId, userId), eq(negotiationLetters.loanId, loanId))
    : eq(negotiationLetters.userId, userId);
  return db
    .select()
    .from(negotiationLetters)
    .where(whereConditions)
    .orderBy(desc(negotiationLetters.createdAt));
}

/**
 * Borrower Guidance Queries
 */
export async function createBorrowerGuidance(userId: number, guidanceData: InsertBorrowerGuidance) {
  if (isDevMode) return dev.devCreateBorrowerGuidance(userId, guidanceData);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(borrowerGuidance).values({ ...guidanceData, userId });
}

/**
 * Notification Queries
 */
export async function createNotification(
  userId: number,
  data: {
    type: dev.AppNotification["type"];
    title: string;
    message: string;
    link?: string;
  }
) {
  if (isDevMode) return dev.devCreateNotification(userId, data);
  // Future: implement with drizzle when DB schema supports notifications
  return null;
}

export async function getUserNotifications(userId: number) {
  if (isDevMode) return dev.devGetUserNotifications(userId);
  return [];
}

export async function getUnreadNotificationCount(userId: number) {
  if (isDevMode) return dev.devGetUnreadCount(userId);
  return 0;
}

export async function markNotificationRead(notificationId: number, userId: number) {
  if (isDevMode) dev.devMarkNotificationRead(notificationId, userId);
}

export async function markAllNotificationsRead(userId: number) {
  if (isDevMode) dev.devMarkAllNotificationsRead(userId);
}

export async function getBorrowerGuidance(userId: number) {
  if (isDevMode) return dev.devGetBorrowerGuidance(userId);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db
    .select()
    .from(borrowerGuidance)
    .where(eq(borrowerGuidance.userId, userId))
    .orderBy(desc(borrowerGuidance.priority), desc(borrowerGuidance.createdAt));
}
