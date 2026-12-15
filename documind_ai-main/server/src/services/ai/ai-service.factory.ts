import type { AIService } from "./ai-service.js";
import { MockAIService } from "./mock-ai.service.js";
import { env } from "../../config/env.js";

export const createAIService = (
  apiKey: string | undefined = env.AI_API_KEY,
  configuredProvider?: AIService,
): AIService => {
  if (apiKey && configuredProvider) {
    return configuredProvider;
  }

  return new MockAIService();
};
