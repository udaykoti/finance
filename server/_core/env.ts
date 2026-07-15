// Mutable API key storage — allows runtime updates via Settings page
let _runtimeApiKey: string | null = null;
let _runtimeApiUrl: string | null = null;

function getEffectiveApiKey(): string {
  return _runtimeApiKey
    ?? process.env.BUILT_IN_FORGE_API_KEY
    ?? process.env.OPENAI_API_KEY
    ?? "";
}

function getEffectiveApiUrl(): string {
  return _runtimeApiUrl
    ?? process.env.BUILT_IN_FORGE_API_URL
    ?? (getEffectiveApiKey() ? "https://api.openai.com" : "");
}

/**
 * Update the API key at runtime (used by the Settings page).
 * This key takes precedence over env vars for the current server session.
 */
export function setApiKey(key: string | null) {
  _runtimeApiKey = key;
  // When a new key is set, also allow a custom URL or default to OpenAI
  if (key && !process.env.BUILT_IN_FORGE_API_URL) {
    _runtimeApiUrl = "https://api.openai.com";
  }
}

/**
 * Get the currently effective API key (runtime > env var).
 */
export function getApiKey(): string {
  return getEffectiveApiKey();
}

export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: getEffectiveApiUrl(),
  forgeApiKey: getEffectiveApiKey(),
  llmModel: process.env.LLM_MODEL ?? "gpt-4o-mini",
};
