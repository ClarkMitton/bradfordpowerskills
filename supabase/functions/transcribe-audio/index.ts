import { corsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { z } from "npm:zod@3.25.76";
import { audioValidationError, azureTranscriptionUrl, normaliseAzureTranscript } from "./azure.ts";

const timedText = z.object({
  text: z.string(),
  offsetMilliseconds: z.number().nonnegative(),
  durationMilliseconds: z.number().nonnegative(),
});
const azureResult = z.object({
  combinedPhrases: z.array(z.object({ text: z.string() })).default([]),
  phrases: z.array(timedText.extend({
    speaker: z.number().int().nonnegative().optional(),
    words: z.array(timedText).optional(),
  })).default([]),
});
const audioInput = z.object({ audio: z.instanceof(File) });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Please submit an audio recording." }, 405);

  // This public audio-in/transcript-out endpoint returns only the caller's
  // submitted content; it reads no stored sessions or private account data.
  try {
    let formData: FormData;
    try { formData = await req.formData(); }
    catch { return json({ error: "Please submit an audio file using the upload form." }, 400); }
    const parsed = audioInput.safeParse({ audio: formData.get("audio") });
    if (!parsed.success) return json({ error: "No audio file provided." }, 400);
    const audioFile = parsed.data.audio;
    const validationError = audioValidationError(audioFile.size);
    if (validationError) return json({ error: validationError }, 400);

    const key = Deno.env.get("AZURE_SPEECH_KEY");
    if (!key) return json({ error: "Azure Speech is not configured. Please check the saved Speech settings." }, 503);
    let url: string;
    try {
      url = azureTranscriptionUrl(Deno.env.get("AZURE_SPEECH_ENDPOINT"), Deno.env.get("AZURE_SPEECH_REGION"));
    } catch {
      return json({ error: "Please check the saved Azure Speech endpoint and region." }, 503);
    }

    // Direct upload: no storage bucket, public audio URL or background job.
    const body = new FormData();
    body.append("audio", audioFile, audioFile.name);
    body.append("definition", JSON.stringify({
      locales: ["en-GB"], diarization: { enabled: true, maxSpeakers: 35 },
    }));
    const response = await fetch(url, {
      method: "POST", headers: { "Ocp-Apim-Subscription-Key": key }, body,
      redirect: "error",
    });
    if (!response.ok) {
      // Do not log raw provider bodies, recordings, credentials or endpoints.
      console.error("Azure Speech request rejected", response.status);
      await response.body?.cancel();
      const error = response.status === 429
        ? "Azure Speech is busy or its usage limit has been reached. Please try again later."
        : response.status === 401 || response.status === 403
        ? "Azure Speech rejected access. Please check the Speech key and your Azure resource's access and pricing tier."
        : response.status === 400 || response.status === 413 || response.status === 415
        ? "Azure could not process this recording. Please use a supported audio file under two hours and smaller than 250 MB."
        : response.status === 404
        ? "Azure Speech could not find this service. Please check the endpoint and fast transcription availability."
        : "Azure Speech could not complete transcription. Please try again later.";
      return json({ error }, response.status >= 400 && response.status < 600 ? response.status : 502);
    }

    const result = azureResult.safeParse(await response.json());
    if (!result.success) return json({ error: "Azure returned an unexpected transcription response." }, 502);
    try { return json(normaliseAzureTranscript(result.data)); }
    catch { return json({ error: "No speech was detected. Please try a clearer recording." }, 422); }
  } catch {
    console.error("Azure Speech transcription request failed");
    return json({ error: "Unable to transcribe audio with Azure. Please try again later." }, 502);
  }
});
