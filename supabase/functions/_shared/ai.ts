// Single integration point for AI analysis.
// Preferred: an Azure OpenAI Standard deployment in UK South (in-region processing).
// TEMPORARY fallback: the Lovable AI gateway, used only while the Azure settings
// are not configured. It does NOT meet the UK-only requirement (agreement
// clause 10.2), so remove LOVABLE_API_KEY once Azure is set up.
// Never log prompts, transcripts or keys.
export type AiConfig =
  | { kind: "azure"; url: string; apiKey: string }
  | { kind: "lovable"; apiKey: string };

type Env = { get(k: string): string | undefined };

export function azureOpenAiConfig(env: Env): AiConfig | null {
  const endpoint = env.get("AZURE_OPENAI_ENDPOINT")?.trim();
  const deployment = env.get("AZURE_OPENAI_DEPLOYMENT")?.trim();
  const apiKey = env.get("AZURE_OPENAI_API_KEY")?.trim();
  if (!endpoint || !deployment || !apiKey) return null;
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || url.username || url.password || url.port ||
      !/\.(openai\.azure\.com|cognitiveservices\.azure\.com|services\.ai\.azure\.com)$/.test(url.hostname)) {
    throw new Error("Azure OpenAI endpoint is invalid.");
  }
  if (!/^[A-Za-z0-9._-]+$/.test(deployment)) throw new Error("Azure OpenAI deployment name is invalid.");
  url.pathname = `/openai/deployments/${deployment}/chat/completions`;
  url.search = `?api-version=${env.get("AZURE_OPENAI_API_VERSION")?.trim() || "2024-10-21"}`;
  url.hash = "";
  return { kind: "azure", url: url.toString(), apiKey };
}

export function aiConfig(env: Env): AiConfig | null {
  const azure = azureOpenAiConfig(env);
  if (azure) return azure;
  const lovable = env.get("LOVABLE_API_KEY");
  if (lovable) {
    console.warn("AI provider: Lovable gateway fallback (not UK-only). Configure AZURE_OPENAI_* settings.");
    return { kind: "lovable", apiKey: lovable };
  }
  return null;
}

// PDFs are "file" parts for Azure and "image_url" data URLs for the gateway.
function forGateway(messages: any[]): any[] {
  return messages.map((m) => Array.isArray(m.content)
    ? { ...m, content: m.content.map((p: any) => p?.type === "file"
        ? { type: "image_url", image_url: { url: p.file.file_data } } : p) }
    : m);
}

export function callAi(
  config: AiConfig,
  body: { messages: any[]; temperature?: number; max_tokens: number },
): Promise<Response> {
  if (config.kind === "azure") {
    const { max_tokens, ...rest } = body;
    return fetch(config.url, {
      method: "POST",
      headers: { "api-key": config.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ ...rest, max_completion_tokens: max_tokens }),
    });
  }
  return fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, messages: forGateway(body.messages), model: "google/gemini-2.5-flash" }),
  });
}
