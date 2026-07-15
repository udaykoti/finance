import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { invokeLLM, LLMError, LLM_ERROR_MESSAGES } from "./_core/llm";
import { getApiKey, setApiKey } from "./_core/env";
import * as db from "./db";
import { calculateAllMetrics } from "./financialMetrics";
import { TRPCError } from "@trpc/server";

/**
 * Convert an LLMError to a user-friendly TRPCError.
 * This ensures frontend gets clean error messages without internal details.
 */
function llmToTrpcError(error: unknown): never {
  if (error instanceof LLMError) {
    console.error(`[LLM] ${error.code}: ${error.message}`);
    const userMessage = LLM_ERROR_MESSAGES[error.code] || LLM_ERROR_MESSAGES.UNKNOWN;
    throw new TRPCError({
      code: error.code === "QUOTA_EXCEEDED" ? "TOO_MANY_REQUESTS"
        : error.code === "INVALID_KEY" ? "UNAUTHORIZED"
        : error.code === "NO_API_KEY" ? "PRECONDITION_FAILED"
        : error.code === "TIMEOUT" ? "TIMEOUT"
        : error.code === "MODEL_NOT_FOUND" ? "NOT_FOUND"
        : "INTERNAL_SERVER_ERROR",
      message: userMessage,
    });
  }
  throw error;
}

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  settings: router({
    /** Get whether an API key is configured (without exposing the key itself) */
    getApiKeyStatus: protectedProcedure.query(() => {
      const key = getApiKey();
      return { configured: !!key };
    }),

    /** Update the API key at runtime (stored in memory, not persisted to .env) */
    updateApiKey: protectedProcedure
      .input(z.object({ apiKey: z.string().min(1) }))
      .mutation(({ input }) => {
        setApiKey(input.apiKey);
        return { success: true };
      }),

    /** Clear the runtime API key (revert to env var or empty) */
    clearApiKey: protectedProcedure.mutation(() => {
      setApiKey(null);
      return { success: true };
    }),
  }),

  loans: router({
    list: protectedProcedure.query(({ ctx }) => {
      return db.getUserLoans(ctx.user.id);
    }),

    create: protectedProcedure
      .input(
        z.object({
          lenderName: z.string().min(1),
          loanType: z.string().min(1),
          outstandingAmount: z.number().positive(),
          emi: z.number().positive(),
          overdueAmount: z.number().default(0),
          overdueDuration: z.number().default(0),
          accountNumber: z.string().optional(),
          interestRate: z.number().default(0),
          remainingTenure: z.number().default(0),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const result = await db.createLoan(ctx.user.id, input as any);
        await db.createNotification(ctx.user.id, {
          type: "loan_added",
          title: "Loan Added",
          message: `${input.lenderName} - ${input.loanType} loan of ₹${(input.outstandingAmount / 100).toFixed(0)} has been added.`,
          link: "/loans",
        });
        return result;
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(({ ctx, input }) => {
        return db.getLoanById(input.id, ctx.user.id);
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          lenderName: z.string().optional(),
          loanType: z.string().optional(),
          outstandingAmount: z.number().positive().optional(),
          emi: z.number().positive().optional(),
          overdueAmount: z.number().optional(),
          overdueDuration: z.number().optional(),
          accountNumber: z.string().optional(),
          interestRate: z.number().optional(),
          remainingTenure: z.number().optional(),
        })
      )
      .mutation(({ ctx, input }) => {
        const { id, ...updateData } = input;
        return db.updateLoan(id, ctx.user.id, updateData);
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ ctx, input }) => {
        return db.deleteLoan(input.id, ctx.user.id);
      }),
  }),

  profile: router({
    get: protectedProcedure.query(({ ctx }) => {
      return db.getBorrowerProfile(ctx.user.id);
    }),

    update: protectedProcedure
      .input(
        z.object({
          monthlyIncome: z.number().positive(),
          monthlyExpenses: z.number().default(0),
          employmentStatus: z.string().default("employed"),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const result = await db.upsertBorrowerProfile(ctx.user.id, input);
        await db.createNotification(ctx.user.id, {
          type: "profile_updated",
          title: "Profile Updated",
          message: "Your financial profile has been updated successfully.",
          link: "/dashboard",
        });
        return result;
      }),
  }),

  notifications: router({
    list: protectedProcedure.query(({ ctx }) => {
      return db.getUserNotifications(ctx.user.id);
    }),

    getUnreadCount: protectedProcedure.query(({ ctx }) => {
      return db.getUnreadNotificationCount(ctx.user.id);
    }),

    markRead: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ ctx, input }) => {
        return db.markNotificationRead(input.id, ctx.user.id);
      }),

    markAllRead: protectedProcedure.mutation(({ ctx }) => {
      return db.markAllNotificationsRead(ctx.user.id);
    }),
  }),

  financialHealth: router({
    analyze: protectedProcedure.query(async ({ ctx }) => {
      const profile = await db.getBorrowerProfile(ctx.user.id);
      const loans = await db.getUserLoans(ctx.user.id);

      if (!profile || loans.length === 0) {
        return null;
      }

      const totalMonthlyEMI = loans.reduce((sum, loan) => sum + loan.emi, 0);
      const totalOutstandingAmount = loans.reduce(
        (sum, loan) => sum + loan.outstandingAmount,
        0
      );
      const totalOverdueAmount = loans.reduce((sum, loan) => sum + loan.overdueAmount, 0);

      const metrics = calculateAllMetrics({
        monthlyIncome: profile.monthlyIncome,
        totalMonthlyEMI,
        totalOutstandingAmount,
        totalOverdueAmount,
        monthlyExpenses: profile.monthlyExpenses,
      });

      return {
        ...metrics,
        loansCount: loans.length,
        totalOutstandingAmount,
        totalMonthlyEMI,
      };
    }),
  }),

  settlement: router({
    generateRecommendation: protectedProcedure
      .input(z.object({ loanId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        try {
          const loan = await db.getLoanById(input.loanId, ctx.user.id);
          if (!loan || loan.length === 0) {
            throw new Error("Loan not found");
          }

          const profile = await db.getBorrowerProfile(ctx.user.id);
          if (!profile) {
            throw new Error("Borrower profile not found");
          }

          const allLoans = await db.getUserLoans(ctx.user.id);
          const totalMonthlyEMI = allLoans.reduce((sum, l) => sum + l.emi, 0);
          const totalOutstandingAmount = allLoans.reduce(
            (sum, l) => sum + l.outstandingAmount,
            0
          );
          const totalOverdueAmount = allLoans.reduce((sum, l) => sum + l.overdueAmount, 0);

          const metrics = calculateAllMetrics({
            monthlyIncome: profile.monthlyIncome,
            totalMonthlyEMI,
            totalOutstandingAmount,
            totalOverdueAmount,
            monthlyExpenses: profile.monthlyExpenses,
          });

          const loanData = loan[0];
          const settlementAmount = metrics.recommendedSettlementAmount;
          const settlementPercentage = metrics.settlementPercentage / 100;

          const prompt = `You are a financial advisor helping a borrower negotiate with their lender. 
Based on the following financial situation, provide a personalized settlement recommendation:

Loan Details:
- Lender: ${loanData.lenderName}
- Loan Type: ${loanData.loanType}
- Outstanding Amount: ₹${(loanData.outstandingAmount / 100).toFixed(2)}
- Monthly EMI: ₹${(loanData.emi / 100).toFixed(2)}
- Overdue Amount: ₹${(loanData.overdueAmount / 100).toFixed(2)}
- Overdue Duration: ${loanData.overdueDuration} months

Borrower Financial Profile:
- Monthly Income: ₹${(profile.monthlyIncome / 100).toFixed(2)}
- Monthly Expenses: ₹${(profile.monthlyExpenses / 100).toFixed(2)}
- Monthly Surplus: ₹${(metrics.monthlySurplus / 100).toFixed(2)}
- EMI to Income Ratio: ${(metrics.emiRatio / 100).toFixed(2)}%
- Debt Stress Level: ${metrics.debtStressLevel}
- Financial Health Score: ${metrics.financialHealthScore}/100

Recommended Settlement:
- Settlement Amount: ₹${(settlementAmount / 100).toFixed(2)} (${settlementPercentage.toFixed(2)}% of outstanding amount)

Please provide:
1. A detailed settlement recommendation explaining why this amount is realistic
2. Key negotiation points the borrower can use
3. Suggested repayment timeline
4. Tips for improving their financial situation

Keep the response professional, empathetic, and actionable.`;

          const response = await invokeLLM({
            messages: [
              {
                role: "user",
                content: prompt,
              },
            ],
          });

          const recommendationText =
            typeof response.choices[0]?.message.content === "string"
              ? response.choices[0].message.content
              : "Unable to generate recommendation";

          const recommendation = await db.createSettlementRecommendation(ctx.user.id, {
            loanId: input.loanId,
            recommendedSettlementAmount: settlementAmount,
            settlementPercentage: metrics.settlementPercentage,
            recommendationText,
            debtStressLevel: metrics.debtStressLevel,
            financialHealthScore: metrics.financialHealthScore,
            monthlySurplus: metrics.monthlySurplus,
            emiRatio: metrics.emiRatio,
          } as any);

          const settlementFormatted = `₹${(settlementAmount / 100).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
          await db.createNotification(ctx.user.id, {
            type: "settlement_generated",
            title: "Settlement Generated",
            message: `Settlement recommendation for ${loanData.lenderName} (${settlementFormatted}) is ready.`,
            link: "/settlement",
          });

          return recommendation;
        } catch (error) {
          llmToTrpcError(error);
        }
      }),

    getLatest: protectedProcedure
      .input(z.object({ loanId: z.number() }))
      .query(({ ctx, input }) => {
        return db.getLatestSettlementRecommendation(input.loanId, ctx.user.id);
      }),
  }),

  negotiation: router({
    generateLetter: protectedProcedure
      .input(
        z.object({
          loanId: z.number(),
          letterType: z.enum(["settlement_request", "negotiation_email", "hardship_letter"]),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          const loan = await db.getLoanById(input.loanId, ctx.user.id);
          if (!loan || loan.length === 0) {
            throw new Error("Loan not found");
          }

          const profile = await db.getBorrowerProfile(ctx.user.id);
          if (!profile) {
            throw new Error("Borrower profile not found");
          }

          const recommendation = await db.getLatestSettlementRecommendation(
            input.loanId,
            ctx.user.id
          );
          if (!recommendation) {
            throw new Error("No settlement recommendation found. Please generate one first.");
          }

          const loanData = loan[0];
          const letterTypeDescriptions = {
            settlement_request:
              "a formal settlement request letter proposing a one-time settlement",
            negotiation_email:
              "a professional email to the lender proposing a negotiated settlement",
            hardship_letter:
              "a hardship letter explaining the borrower's financial difficulties and requesting settlement",
          };

          const prompt = `You are an expert in debt settlement and negotiation. Write ${letterTypeDescriptions[input.letterType]} for the following situation:

Loan Details:
- Lender: ${loanData.lenderName}
- Loan Type: ${loanData.loanType}
- Outstanding Amount: ₹${(loanData.outstandingAmount / 100).toFixed(2)}
- Monthly EMI: ₹${(loanData.emi / 100).toFixed(2)}
- Overdue Amount: ₹${(loanData.overdueAmount / 100).toFixed(2)}
- Account Number: ${loanData.accountNumber || "Not provided"}

Borrower Information:
- Monthly Income: ₹${(profile.monthlyIncome / 100).toFixed(2)}
- Monthly Expenses: ₹${(profile.monthlyExpenses / 100).toFixed(2)}
- Debt Stress Level: ${recommendation.debtStressLevel}

Settlement Proposal:
- Proposed Amount: ₹${(recommendation.recommendedSettlementAmount / 100).toFixed(2)}
- Settlement Percentage: ${(recommendation.settlementPercentage / 100).toFixed(2)}%

Please write a ${input.letterType.replace(/_/g, " ")} that:
1. Is professional and respectful in tone
2. Clearly states the proposed settlement amount
3. Explains the borrower's financial situation (without oversharing)
4. Proposes a reasonable payment timeline
5. Includes a call to action for the lender to respond
6. Is formatted as a proper business letter or email

The letter should be persuasive yet realistic, showing the lender that settlement is better than prolonged default.`;

          const response = await invokeLLM({
            messages: [
              {
                role: "user",
                content: prompt,
              },
            ],
          });

          const letterContent =
            typeof response.choices[0]?.message.content === "string"
              ? response.choices[0].message.content
              : "Unable to generate letter";

          const negotiationLetter = await db.createNegotiationLetter(ctx.user.id, {
            loanId: input.loanId,
            lenderName: loanData.lenderName,
            letterType: input.letterType as string,
            letterContent,
            proposedAmount: recommendation.recommendedSettlementAmount,
            proposedTimeline: "To be discussed with lender",
          } as any);

          const letterTypeLabel = input.letterType === "settlement_request" ? "Settlement Request Letter"
            : input.letterType === "negotiation_email" ? "Negotiation Email"
            : "Hardship Letter";
          await db.createNotification(ctx.user.id, {
            type: "letter_generated",
            title: "Letter Generated",
            message: `${letterTypeLabel} for ${loanData.lenderName} has been generated.`,
            link: "/negotiation",
          });

          return negotiationLetter;
        } catch (error) {
          llmToTrpcError(error);
        }
      }),

    getHistory: protectedProcedure
      .input(z.object({ loanId: z.number().optional() }))
      .query(({ ctx, input }) => {
        return db.getNegotiationLetters(ctx.user.id, input.loanId);
      }),
  }),

  guidance: router({
    generate: protectedProcedure.mutation(async ({ ctx }) => {
      try {
        const profile = await db.getBorrowerProfile(ctx.user.id);
        if (!profile) {
          throw new Error("Borrower profile not found");
        }

        const loans = await db.getUserLoans(ctx.user.id);
        if (loans.length === 0) {
          throw new Error("No loans found");
        }

        const totalMonthlyEMI = loans.reduce((sum, loan) => sum + loan.emi, 0);
        const totalOutstandingAmount = loans.reduce(
          (sum, loan) => sum + loan.outstandingAmount,
          0
        );
        const totalOverdueAmount = loans.reduce((sum, loan) => sum + loan.overdueAmount, 0);

        const metrics = calculateAllMetrics({
          monthlyIncome: profile.monthlyIncome,
          totalMonthlyEMI,
          totalOutstandingAmount,
          totalOverdueAmount,
          monthlyExpenses: profile.monthlyExpenses,
        });

        const prompt = `Based on the following financial profile, provide 3-5 actionable tips for improving debt management and financial health:

Financial Profile:
- Monthly Income: ₹${(profile.monthlyIncome / 100).toFixed(2)}
- Monthly Expenses: ₹${(profile.monthlyExpenses / 100).toFixed(2)}
- Monthly Surplus: ₹${(metrics.monthlySurplus / 100).toFixed(2)}
- Total Outstanding Debt: ₹${(totalOutstandingAmount / 100).toFixed(2)}
- EMI to Income Ratio: ${(metrics.emiRatio / 100).toFixed(2)}%
- Debt Stress Level: ${metrics.debtStressLevel}
- Financial Health Score: ${metrics.financialHealthScore}/100
- Number of Loans: ${loans.length}

Please provide:
1. Specific, actionable tips for this borrower's situation
2. Priority areas to focus on
3. Long-term strategies for financial recovery
4. Warning signs to watch out for

Format each tip as a separate, concise recommendation.`;

        const response = await invokeLLM({
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
        });

        const guidanceText =
          typeof response.choices[0]?.message.content === "string"
            ? response.choices[0].message.content
            : "Unable to generate guidance";

        // Parse guidance text into individual tips
        const tips = guidanceText
          .split("\n")
          .filter((line: string) => line.trim().length > 0)
          .slice(0, 5);

        for (const tip of tips) {
          await db.createBorrowerGuidance(ctx.user.id, {
            guidanceType: "recommendation",
            guidanceText: tip as string,
            priority: 1,
          } as any);
        }

        await db.createNotification(ctx.user.id, {
          type: "guidance_generated",
          title: "Guidance Ready",
          message: "New personalized financial guidance tips have been generated.",
          link: "/guidance",
        });

        return tips;
      } catch (error) {
        llmToTrpcError(error);
      }
    }),

    getAll: protectedProcedure.query(({ ctx }) => {
      return db.getBorrowerGuidance(ctx.user.id);
    }),
  }),
});

export type AppRouter = typeof appRouter;
