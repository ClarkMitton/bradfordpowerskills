import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { audioValidationError, azureTranscriptionUrl, normaliseAzureTranscript } from "./azure.ts";

describe("Azure Speech transcription contract", () => {
  it("preserves the transcript, converts timestamps to seconds and retains speaker zero", () => {
    const result = normaliseAzureTranscript({
      combinedPhrases: [{ text: "Good morning." }],
      phrases: [{ text: "Good morning.", offsetMilliseconds: 1200, durationMilliseconds: 800, speaker: 0,
        words: [{ text: "Good", offsetMilliseconds: 1200, durationMilliseconds: 300 },
          { text: "morning.", offsetMilliseconds: 1500, durationMilliseconds: 500 }] }],
    });
    assert.equal(result.text, "Good morning.");
    assert.deepEqual(result.words, [
      { text: "Good", start: 1.2, end: 1.5, speaker: "speaker_0" },
      { text: "morning.", start: 1.5, end: 2, speaker: "speaker_0" },
    ]);
  });
  it("uses real phrase timings and chronological order when words are unavailable", () => {
    const result = normaliseAzureTranscript({ combinedPhrases: [], phrases: [
      { text: "Second.", offsetMilliseconds: 32000, durationMilliseconds: 2000, speaker: 1 },
      { text: "First.", offsetMilliseconds: 0, durationMilliseconds: 1000 },
    ] });
    assert.equal(result.text, "First. Second.");
    assert.deepEqual(result.words[1], { text: "Second.", start: 32, end: 34, speaker: "speaker_1" });
    assert.equal(result.words[0].start, 0);
  });
  it("rejects no-speech responses instead of sending empty text for feedback", () => {
    assert.throws(() => normaliseAzureTranscript({ combinedPhrases: [], phrases: [] }), /No speech/);
  });
  it("rejects empty and oversized recordings but accepts valid sizes", () => {
    assert.match(audioValidationError(1023)!, /record again/);
    assert.equal(audioValidationError(1024), null);
    assert.match(audioValidationError(160 * 1024 * 1024)!, /smaller than/);
  });
  it("uses the configured Azure endpoint and current fast transcription API", () => {
    assert.equal(azureTranscriptionUrl("https://example.cognitiveservices.azure.com/", "uksouth"),
      "https://example.cognitiveservices.azure.com/speechtotext/transcriptions:transcribe?api-version=2025-10-15");
    assert.match(azureTranscriptionUrl(undefined, "uksouth"), /^https:\/\/uksouth.api.cognitive.microsoft.com\//);
    assert.throws(() => azureTranscriptionUrl("https://example.com", "uksouth"), /invalid/);
  });
});