import { assertEquals, assertThrows } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { azureOpenAiConfig } from "./ai.ts";

const env = (o: Record<string, string>) => ({ get: (k: string) => o[k] });

Deno.test("builds a UK South Azure OpenAI chat URL", () => {
  const c = azureOpenAiConfig(env({
    AZURE_OPENAI_ENDPOINT: "https://powered-uks.openai.azure.com/",
    AZURE_OPENAI_DEPLOYMENT: "gpt-4o",
    AZURE_OPENAI_API_KEY: "k",
  }));
  assertEquals(c?.url, "https://powered-uks.openai.azure.com/openai/deployments/gpt-4o/chat/completions?api-version=2024-10-21");
});

Deno.test("returns null when settings are missing", () => {
  assertEquals(azureOpenAiConfig(env({})), null);
});

Deno.test("rejects non-Azure endpoints", () => {
  assertThrows(() => azureOpenAiConfig(env({
    AZURE_OPENAI_ENDPOINT: "https://evil.example.com",
    AZURE_OPENAI_DEPLOYMENT: "gpt-4o",
    AZURE_OPENAI_API_KEY: "k",
  })));
});
