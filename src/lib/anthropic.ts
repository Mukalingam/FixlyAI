import Anthropic from "@anthropic-ai/sdk";

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export const MODELS = {
  classification: "claude-sonnet-4-5-20250929",
  chatbot: "claude-sonnet-4-5-20250929",
  kb_generation: "claude-sonnet-4-5-20250929",
  resolution: "claude-sonnet-4-5-20250929",
  rca: "claude-sonnet-4-5-20250929",
} as const;
