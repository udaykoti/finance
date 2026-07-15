import { ENV, getApiKey } from "./env";

export type Role = "system" | "user" | "assistant" | "tool" | "function";

// ── LLM Error Codes ────────────────────────────────────────────────────────
export class LLMError extends Error {
  constructor(
    public code: LLMErrorCode,
    message: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = "LLMError";
  }
}

export type LLMErrorCode =
  | "NO_API_KEY"
  | "QUOTA_EXCEEDED"
  | "RATE_LIMITED"
  | "INVALID_KEY"
  | "TIMEOUT"
  | "NETWORK_ERROR"
  | "MODEL_NOT_FOUND"
  | "UNKNOWN";

export const LLM_ERROR_MESSAGES: Record<LLMErrorCode, string> = {
  NO_API_KEY: "API key not configured. Please add your API key in Settings.",
  QUOTA_EXCEEDED: "API quota exceeded. Please update your API key or check your billing.",
  RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
  INVALID_KEY: "Invalid API key. Please update your API key in Settings.",
  TIMEOUT: "Request timed out. Please try again.",
  NETWORK_ERROR: "Network error. Please check your connection and try again.",
  MODEL_NOT_FOUND: "AI model not found. Please check your provider configuration.",
  UNKNOWN: "An unexpected error occurred. Please try again.",
};

export type TextContent = {
  type: "text";
  text: string;
};

export type ImageContent = {
  type: "image_url";
  image_url: {
    url: string;
    detail?: "auto" | "low" | "high";
  };
};

export type FileContent = {
  type: "file_url";
  file_url: {
    url: string;
    mime_type?: "audio/mpeg" | "audio/wav" | "application/pdf" | "audio/mp4" | "video/mp4" ;
  };
};

export type MessageContent = string | TextContent | ImageContent | FileContent;

export type Message = {
  role: Role;
  content: MessageContent | MessageContent[];
  name?: string;
  tool_call_id?: string;
};

export type Tool = {
  type: "function";
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
};

export type ToolChoicePrimitive = "none" | "auto" | "required";
export type ToolChoiceByName = { name: string };
export type ToolChoiceExplicit = {
  type: "function";
  function: {
    name: string;
  };
};

export type ToolChoice =
  | ToolChoicePrimitive
  | ToolChoiceByName
  | ToolChoiceExplicit;

export type InvokeParams = {
  messages: Message[];
  tools?: Tool[];
  toolChoice?: ToolChoice;
  tool_choice?: ToolChoice;
  maxTokens?: number;
  max_tokens?: number;
  outputSchema?: OutputSchema;
  output_schema?: OutputSchema;
  responseFormat?: ResponseFormat;
  response_format?: ResponseFormat;
  model?: string;
  thinking?: Record<string, unknown>;
  reasoning?: Record<string, unknown>;
};

export type ToolCall = {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
};

export type InvokeResult = {
  id: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: Role;
      content: string | Array<TextContent | ImageContent | FileContent>;
      tool_calls?: ToolCall[];
    };
    finish_reason: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
};

export type JsonSchema = {
  name: string;
  schema: Record<string, unknown>;
  strict?: boolean;
};

export type OutputSchema = JsonSchema;

export type ResponseFormat =
  | { type: "text" }
  | { type: "json_object" }
  | { type: "json_schema"; json_schema: JsonSchema };

const ensureArray = (
  value: MessageContent | MessageContent[]
): MessageContent[] => (Array.isArray(value) ? value : [value]);

const normalizeContentPart = (
  part: MessageContent
): TextContent | ImageContent | FileContent => {
  if (typeof part === "string") {
    return { type: "text", text: part };
  }

  if (part.type === "text") {
    return part;
  }

  if (part.type === "image_url") {
    return part;
  }

  if (part.type === "file_url") {
    return part;
  }

  throw new Error("Unsupported message content part");
};

const normalizeMessage = (message: Message) => {
  const { role, name, tool_call_id } = message;

  if (role === "tool" || role === "function") {
    const content = ensureArray(message.content)
      .map(part => (typeof part === "string" ? part : JSON.stringify(part)))
      .join("\n");

    return {
      role,
      name,
      tool_call_id,
      content,
    };
  }

  const contentParts = ensureArray(message.content).map(normalizeContentPart);

  // If there's only text content, collapse to a single string for compatibility
  if (contentParts.length === 1 && contentParts[0].type === "text") {
    return {
      role,
      name,
      content: contentParts[0].text,
    };
  }

  return {
    role,
    name,
    content: contentParts,
  };
};

const normalizeToolChoice = (
  toolChoice: ToolChoice | undefined,
  tools: Tool[] | undefined
): "none" | "auto" | ToolChoiceExplicit | undefined => {
  if (!toolChoice) return undefined;

  if (toolChoice === "none" || toolChoice === "auto") {
    return toolChoice;
  }

  if (toolChoice === "required") {
    if (!tools || tools.length === 0) {
      throw new Error(
        "tool_choice 'required' was provided but no tools were configured"
      );
    }

    if (tools.length > 1) {
      throw new Error(
        "tool_choice 'required' needs a single tool or specify the tool name explicitly"
      );
    }

    return {
      type: "function",
      function: { name: tools[0].function.name },
    };
  }

  if ("name" in toolChoice) {
    return {
      type: "function",
      function: { name: toolChoice.name },
    };
  }

  return toolChoice;
};

const resolveApiUrl = () => {
  const url = ENV.forgeApiUrl;
  if (url && url.trim().length > 0) {
    return `${url.replace(/\/$/, "")}/v1/chat/completions`;
  }
  // Fallback — if we have a key but no URL, default to OpenAI
  const key = getApiKey();
  if (key) return "https://api.openai.com/v1/chat/completions";
  return "https://forge.manus.im/v1/chat/completions";
};

const assertApiKey = () => {
  if (!getApiKey()) {
    throw new LLMError(
      "NO_API_KEY",
      "LLM API key is not configured. Set BUILT_IN_FORGE_API_KEY or OPENAI_API_KEY in your .env file."
    );
  }
};

const normalizeResponseFormat = ({
  responseFormat,
  response_format,
  outputSchema,
  output_schema,
}: {
  responseFormat?: ResponseFormat;
  response_format?: ResponseFormat;
  outputSchema?: OutputSchema;
  output_schema?: OutputSchema;
}):
  | { type: "json_schema"; json_schema: JsonSchema }
  | { type: "text" }
  | { type: "json_object" }
  | undefined => {
  const explicitFormat = responseFormat || response_format;
  if (explicitFormat) {
    if (
      explicitFormat.type === "json_schema" &&
      !explicitFormat.json_schema?.schema
    ) {
      throw new Error(
        "responseFormat json_schema requires a defined schema object"
      );
    }
    return explicitFormat;
  }

  const schema = outputSchema || output_schema;
  if (!schema) return undefined;

  if (!schema.name || !schema.schema) {
    throw new Error("outputSchema requires both name and schema");
  }

  return {
    type: "json_schema",
    json_schema: {
      name: schema.name,
      schema: schema.schema,
      ...(typeof schema.strict === "boolean" ? { strict: schema.strict } : {}),
    },
  };
};

const RETRY_MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 500;
const RETRY_MAX_DELAY_MS = 30_000;
const REQUEST_TIMEOUT_MS = 60_000;

type FetchInit = NonNullable<Parameters<typeof fetch>[1]>;

const sleep = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

const parseRetryAfter = (value: string | null): number | undefined => {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const at = Date.parse(value);
  return Number.isNaN(at) ? undefined : Math.max(0, at - Date.now());
};

// Equal-jitter exponential backoff. The cap/2 floor guarantees a minimum
// delay so a misbehaving caller loop slows down instead of hammering the
// upstream while it keeps returning errors.
const computeBackoffDelay = (
  attempt: number,
  retryAfterMs?: number
): number => {
  const cap = Math.min(RETRY_BASE_DELAY_MS * 2 ** attempt, RETRY_MAX_DELAY_MS);
  const jittered = cap / 2 + Math.random() * (cap / 2);
  return Math.min(Math.max(jittered, retryAfterMs ?? 0), RETRY_MAX_DELAY_MS);
};

// Parse the error body to detect specific error types (e.g. insufficient_quota)
const parseErrorBody = async (
  response: Response
): Promise<{ code: LLMErrorCode; message: string } | null> => {
  try {
    const text = await response.text();
    let body: any;
    try {
      body = JSON.parse(text);
    } catch {
      return null;
    }

    if (response.status === 429) {
      const errorMsg = body?.error?.message?.toLowerCase() || "";
      if (errorMsg.includes("insufficient_quota") || errorMsg.includes("quota")) {
        return { code: "QUOTA_EXCEEDED", message: text };
      }
      return { code: "RATE_LIMITED", message: text };
    }

    if (response.status === 401) {
      const errorMsg = body?.error?.code || "";
      if (errorMsg === "invalid_api_key" || body?.error?.message?.includes("invalid")) {
        return { code: "INVALID_KEY", message: text };
      }
      return { code: "INVALID_KEY", message: text };
    }

    if (response.status === 404 && text.includes("model")) {
      return { code: "MODEL_NOT_FOUND", message: text };
    }

    return null;
  } catch {
    return null;
  }
};

// Determine if an error should be retried
const isRetryableError = (code: LLMErrorCode): boolean => {
  return code === "RATE_LIMITED" || code === "NETWORK_ERROR" || code === "TIMEOUT";
};

// Retries non-2xx responses and network errors with exponential backoff.
// Does NOT retry non-retryable errors (quota exceeded, invalid key, etc.).
const fetchWithBackoff = async (
  url: string,
  init: FetchInit
): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const originalSignal = init.signal;
  const combinedSignal = originalSignal
    ? anySignal([originalSignal, controller.signal])
    : controller.signal;

  const initWithTimeout: FetchInit = {
    ...init,
    signal: combinedSignal,
  };

  let lastError: unknown;

  for (let attempt = 0; attempt <= RETRY_MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(url, initWithTimeout);
      clearTimeout(timeoutId);

      if (response.ok) {
        return response;
      }

      if (attempt === RETRY_MAX_RETRIES) {
        // Last attempt — parse and throw a proper LLMError
        const parsed = await parseErrorBody(response);
        if (parsed) {
          throw new LLMError(parsed.code, parsed.message, response.status);
        }
        const errorText = await response.text();
        throw new LLMError("UNKNOWN", errorText, response.status);
      }

      // Check if this is a non-retryable error
      const parsed = await parseErrorBody(response);
      if (parsed && !isRetryableError(parsed.code)) {
        throw new LLMError(parsed.code, parsed.message, response.status);
      }

      const retryAfterMs = parseRetryAfter(
        response.headers.get("retry-after")
      );
      try {
        await response.body?.cancel();
      } catch {
        // Body already settled; nothing to clean up.
      }
      console.warn(
        `[LLM] Retry ${attempt + 1}/${RETRY_MAX_RETRIES} after status ${response.status} — ${parsed?.code || "UNKNOWN"}`
      );
      await sleep(computeBackoffDelay(attempt, retryAfterMs));
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof LLMError) {
        throw error; // Non-retryable — rethrow immediately
      }

      if (error instanceof DOMException && error.name === "AbortError") {
        throw new LLMError("TIMEOUT", "LLM request timed out");
      }

      lastError = error;
      if (attempt === RETRY_MAX_RETRIES) {
        throw new LLMError(
          "NETWORK_ERROR",
          error instanceof Error ? error.message : "Network error"
        );
      }

      console.warn(
        `[LLM] Retry ${attempt + 1}/${RETRY_MAX_RETRIES} after network error: ${error instanceof Error ? error.message : "Unknown"}`
      );
      await sleep(computeBackoffDelay(attempt));
    }
  }

  clearTimeout(timeoutId);
  throw lastError instanceof LLMError
    ? lastError
    : new LLMError("NETWORK_ERROR", "LLM request failed after exhausting retries");
};

// Combine multiple AbortSignals into one
function anySignal(signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController();
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason);
      return controller.signal;
    }
    signal.addEventListener("abort", () => controller.abort(signal.reason), {
      once: true,
    });
  }
  return controller.signal;
}

export async function invokeLLM(params: InvokeParams): Promise<InvokeResult> {
  assertApiKey();

  const {
    messages,
    tools,
    toolChoice,
    tool_choice,
    outputSchema,
    output_schema,
    responseFormat,
    response_format,
    model,
    thinking,
    reasoning,
    maxTokens,
    max_tokens,
  } = params;

  const payload: Record<string, unknown> = {
    messages: messages.map(normalizeMessage),
  };

  // Default model is configurable via LLM_MODEL env var.
  // For OpenAI: gpt-4o-mini, gpt-4o
  // For Groq:   llama-3.3-70b-versatile, mixtral-8x7b-32768
  // For OpenRouter: any model supported by the provider
  payload.model = model || ENV.llmModel;

  if (tools && tools.length > 0) {
    payload.tools = tools;
  }

  const normalizedToolChoice = normalizeToolChoice(
    toolChoice || tool_choice,
    tools
  );
  if (normalizedToolChoice) {
    payload.tool_choice = normalizedToolChoice;
  }

  const resolvedMaxTokens = max_tokens ?? maxTokens;
  if (typeof resolvedMaxTokens === "number") {
    payload.max_tokens = resolvedMaxTokens;
  }

  if (thinking) {
    payload.thinking = thinking;
  }
  if (reasoning) {
    payload.reasoning = reasoning;
  }

  const normalizedResponseFormat = normalizeResponseFormat({
    responseFormat,
    response_format,
    outputSchema,
    output_schema,
  });

  if (normalizedResponseFormat) {
    payload.response_format = normalizedResponseFormat;
  }

  const response = await fetchWithBackoff(resolveApiUrl(), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${getApiKey()}`,
    },
    body: JSON.stringify(payload),
  });

  // Response is always ok here because fetchWithBackoff throws on errors
  // (the ok check and error creation happens inside fetchWithBackoff now)

  return (await response.json()) as InvokeResult;
}

export type ModelInfo = {
  id: string;
  object: string;
  created: number;
  owned_by: string;
};

export type ModelsResponse = {
  object: string;
  data: ModelInfo[];
};

export async function listLLMModels(): Promise<ModelsResponse> {
  assertApiKey();

  const url = (() => {
    const apiUrl = ENV.forgeApiUrl;
    if (apiUrl && apiUrl.trim().length > 0) {
      return `${apiUrl.replace(/\/$/, "")}/v1/models`;
    }
    const key = getApiKey();
    if (key) return "https://api.openai.com/v1/models";
    return "https://forge.manus.im/v1/models";
  })();

  const response = await fetchWithBackoff(url, {
    headers: { authorization: `Bearer ${getApiKey()}` },
  });

  // Response is always ok here because fetchWithBackoff throws on errors

  return (await response.json()) as ModelsResponse;
}
