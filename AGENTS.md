# Project architecture

- Audio transcription runs only in `transcribe-audio` using server-side Azure Speech settings; preserve the `{ text, words, audioEvents }` contract and seconds-based timestamps so all session paths share one provider integration.
- Keep transcription audio ephemeral: upload directly to the provider without app storage or public recording URLs, and never log recordings, transcripts or secret values.