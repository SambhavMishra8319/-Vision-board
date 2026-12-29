import "server-only";
import { z } from "zod";

/** Failure from an AI provider, with a message that is safe to show. */
export class AiError extends Error {}

export type AiRequest<T> = {
  system: string;
  prompt: string;
  /** Shape sent to the provider and used to validate what comes back. */
  schema: z.ZodType<T>;
};

export interface AiProvider {
  readonly name: string;
  generate<T>(request: AiRequest<T>): Promise<T>;
}

const TIMEOUT_MS = 50_000;

/** Returns the configured provider, or null. Missing settings mean "off". */
export function getAiProvider(env: NodeJS.ProcessEnv = process.env): AiProvider | null {
  const { AI_PROVIDER, AI_MODEL: model, AI_API_KEY: apiKey, AI_BASE_URL: baseUrl } = env;
  if (!model) return null;
  if (AI_PROVIDER === "openai-compatible" && baseUrl) return openAiCompatible({ model, apiKey, baseUrl });
  if (AI_PROVIDER === "anthropic" && apiKey) return anthropic({ model, apiKey });
  return null;
}

/** Works with any /chat/completions server that supports JSON schema output. */
function openAiCompatible(config: { model: string; apiKey?: string; baseUrl: string }): AiProvider {
  return {
    name: "openai-compatible",
    async generate({ system, prompt, schema }) {
      const body = await post(
        `${config.baseUrl.replace(/\/$/, "")}/chat/completions`,
        config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {},
        {
          model: config.model,
          messages: [
            { role: "system", content: system },
            { role: "user", content: prompt },
          ],
          response_format: {
            type: "json_schema",
            json_schema: { name: "response", strict: true, schema: jsonSchema(schema) },
          },
        },
      );
      const parsed = z
        .object({ choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1) })
        .safeParse(body);
      return parseReply(parsed.data?.choices[0].message.content, schema);
    },
  };
}

function anthropic(config: { model: string; apiKey: string }): AiProvider {
  return {
    name: "anthropic",
    async generate({ system, prompt, schema }) {
      const body = await post(
        "https://api.anthropic.com/v1/messages",
        { "x-api-key": config.apiKey, "anthropic-version": "2026-10-21" },
        {
          model: config.model,
          max_tokens: 8000,
          system,
          messages: [{ role: "user", content: prompt }],
          output_config: { format: { type: "json_schema", schema: jsonSchema(schema) } },
        },
      );
      const parsed = z
        .object({
          stop_reason: z.string(),
          content: z.array(z.object({ type: z.string(), text: z.string().optional() })),
        })
        .safeParse(body);
      // Output is only guaranteed to match the schema when the turn ended normally.
      if (parsed.data && parsed.data.stop_reason !== "end_turn") {
        throw new AiError("The assistant couldn't finish that answer. Try rephrasing it.");
      }
      return parseReply(parsed.data?.content.find((c) => c.type === "text")?.text, schema);
    },
  };
}

function jsonSchema(schema: z.ZodType) {
  const { $schema: _dialect, ...rest } = z.toJSONSchema(schema);
  void _dialect;
  return rest;
}

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AiError("The assistant didn't respond. Please try again.");
  }
  if (!response.ok) {
    console.error("[ai] provider returned", response.status);
    if (response.status === 401 || response.status === 403) {
      throw new AiError("The AI provider rejected its credentials. Check the server configuration.");
    }
    if (response.status === 429) throw new AiError("The assistant is busy. Try again in a minute.");
    throw new AiError("The assistant had a problem. Please try again.");
  }
  return response.json().catch(() => null);
}

function parseReply<T>(text: string | undefined, schema: z.ZodType<T>): T {
  try {
    return schema.parse(JSON.parse(text ?? ""));
  } catch {
    throw new AiError("The assistant sent an answer we couldn't read. Please try again.");
  }
}
