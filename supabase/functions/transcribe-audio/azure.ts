// Azure fast transcription's millisecond timestamps are adapted to the app's
// existing seconds-based transcription contract.
export interface AzureResult {
  combinedPhrases: Array<{ text: string }>;
  phrases: Array<{
    text: string;
    offsetMilliseconds: number;
    durationMilliseconds: number;
    speaker?: number;
    words?: Array<{ text: string; offsetMilliseconds: number; durationMilliseconds: number }>;
  }>;
}

export function audioValidationError(size: number): string | null {
  if (size < 1024) return "This recording is too short or empty. Please record again.";
  if (size >= 160 * 1024 * 1024) return "Please upload an audio file smaller than 160 MB (about 15 minutes).";
  return null;
}

export function azureTranscriptionUrl(endpoint: string | undefined, region: string | undefined): string {
  const base = endpoint?.trim() || (region?.trim() && `https://${region.trim()}.api.cognitive.microsoft.com`);
  if (!base) throw new Error("Azure Speech settings are missing.");
  const url = new URL(base);
  if (url.protocol !== "https:" || url.username || url.password || url.port ||
      !/\.(api\.cognitive\.microsoft\.com|cognitiveservices\.azure\.com|services\.ai\.azure\.com)$/.test(url.hostname)) {
    throw new Error("Azure Speech endpoint is invalid.");
  }
  url.pathname = "/speechtotext/transcriptions:transcribe";
  url.search = "?api-version=2025-10-15";
  url.hash = "";
  return url.toString();
}

export function normaliseAzureTranscript(result: AzureResult) {
  const phrases = [...result.phrases].sort((a, b) => a.offsetMilliseconds - b.offsetMilliseconds);
  const text = result.combinedPhrases.map(p => p.text).join(" ").trim() || phrases.map(p => p.text).join(" ").trim();
  if (!text) throw new Error("No speech was detected. Please try a clearer recording.");
  const words = phrases.flatMap(phrase => {
    // Keep real phrase-level timestamps when Azure omits word-level timings;
    // never invent individual word timings.
    const timedWords = phrase.words?.length ? phrase.words : [phrase];
    return timedWords.map(word => ({
      text: word.text,
      start: word.offsetMilliseconds / 1000,
      end: (word.offsetMilliseconds + word.durationMilliseconds) / 1000,
      ...(phrase.speaker !== undefined ? { speaker: `speaker_${phrase.speaker}` } : {}),
    }));
  }).sort((a, b) => a.start - b.start);
  return { text, words, audioEvents: [] };
}