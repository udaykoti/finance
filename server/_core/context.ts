import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { DEV_USER } from "../devStore";
import { sdk } from "./sdk";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

const isDevMode = !process.env.DATABASE_URL && process.env.NODE_ENV !== "production";

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  // When no database is configured (local dev), auto-authenticate as dev user.
  if (isDevMode) {
    return { req: opts.req, res: opts.res, user: DEV_USER };
  }

  let user: User | null = null;

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
