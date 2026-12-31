import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

export const MODEL = "claude-opus-5-6";
type Content = Anthropic.Beta.BetaContentBlockParam[];
export type Usage = { inputTokens: number; outputTokens: number; costUsd: number };

/** Anything that stops an agent giving a usable answer. The file then goes to a person. */
export class AgentError extends Error {}

/** One question to Claude, with the answer held to a fixed shape. */
export async function ask<T extends z.ZodType>(opts: { system: string; content: Content; schema: T; client?: Anthropic }) {
  const client = opts.client ?? new Anthropic();
  let res;
  try {
    res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: opts.system,
      messages: [{ role: "user", content: opts.content }],
      output_config: { effort: "medium", format: betaZodOutputFormat(opts.schema) },
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new AgentError("Claude rejected the API key", { cause: e });
    if (e instanceof Anthropic.RateLimitError) throw new AgentError("Claude is busy. Try again in a minute", { cause: e });
    if (e instanceof Anthropic.APIError) throw new AgentError(`Claude could not answer (${e.status ?? "no connection"})`, { cause: e });
    throw new AgentError("Claude's answer was not in the expected shape", { cause: e });
  }
  if (res.stop_reason !== "end_turn" || !res.parsed_output) throw new AgentError(`Claude gave no usable answer (${res.stop_reason})`);
  const u = res.usage;
  const inputTokens = u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
  // List price for Claude Opus 5.6: $4 in and $20 out per million tokens.
  const usage: Usage = { inputTokens, outputTokens: u.output_tokens, costUsd: (inputTokens * 4 + u.output_tokens * 20) / 1e6 };
  return { answer: res.parsed_output as z.infer<T>, model: res.model, usage };
}
