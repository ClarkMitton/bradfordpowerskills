import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Art } from "@/components/brand/Art";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Mic, Square, Upload, Play, Pause, Trash2, Download, Zap, ClipboardPaste, ArrowLeft, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const FEEDBACK_CATEGORIES = [
  { id: "questioning", label: "Questioning Techniques" },
  { id: "clarity", label: "Clarity of Explanation" },
  { id: "tone", label: "Tone and Emotional Climate" },
  { id: "participation", label: "Student Participation and Voice Distribution" },
  { id: "listening", label: "Responsive Listening and Feedback" },
];

const LEARNER_LEVELS = [
  { value: "primary", label: "Primary (Reception - Year 2)" },
  { value: "ks1", label: "KS1 (Years 1-2)" },
  { value: "ks2", label: "KS2 (Years 3-6)" },
  { value: "ks3", label: "KS3 (Years 7-9)" },
  { value: "ks4", label: "KS4 (Years 10-11 / GCSE)" },
  { value: "ks5", label: "KS5 (Years 12-13 / A-Level)" },
  { value: "fe", label: "Further Education" },
  { value: "he", label: "Higher Education" },
  { value: "adult", label: "Adult Learners" },
];

const MAX_RECORDING_SECONDS = 15 * 60;
const MIN_TRANSCRIPT_CHARS = 300;
const MAX_TRANSCRIPT_CHARS = 20000; // ~15 minutes of speech is roughly 14,000 characters
const UPLOAD_TOLERANCE_SECONDS = 30;

export interface SessionDetails {
  learnerLevel: string;
  subject: string;
  selectedCategories: string[];
}

interface AudioRecorderProps {
  onFastFeedback: (audioBlob: Blob, fileName: string, sessionDetails: SessionDetails) => void;
  onTranscriptSubmit?: (transcript: string, sessionDetails: SessionDetails) => void;
}

export function AudioRecorder({ onFastFeedback, onTranscriptSubmit }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [isPlaying, setIsPlaying] = useState(false);

  // Input mode and recording notice
  const [inputMode, setInputMode] = useState<"audio" | "paste">("audio");
  const [pastedTranscript, setPastedTranscript] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);

  // Session details
  const [learnerLevel, setLearnerLevel] = useState<string>("");
  const [subject, setSubject] = useState<string>("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [allCategoriesSelected, setAllCategoriesSelected] = useState(true);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { toast } = useToast();

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        setFileName(`powered-recording-${Date.now()}.webm`);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          const next = prev + 1;
          if (next >= MAX_RECORDING_SECONDS) {
            if (timerRef.current) clearInterval(timerRef.current);
            if (mediaRecorderRef.current?.state === "recording") {
              mediaRecorderRef.current.stop();
            }
            setIsRecording(false);
            toast({
              title: "Recording stopped at 15 minutes",
              description: "Recordings are limited to 15 minutes.",
            });
          }
          return next;
        });
      }, 1000);
    } catch (error) {
      toast({
        title: "Microphone Access Required",
        description: "Please allow microphone access to record your session.",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const validTypes = ["audio/mp3", "audio/mpeg", "audio/wav", "audio/m4a", "audio/webm", "audio/ogg"];
      if (!validTypes.some((type) => file.type.includes(type.split("/")[1]))) {
        toast({
          title: "Invalid File Type",
          description: "Please upload an audio file (MP3, WAV, M4A, WebM, or OGG).",
          variant: "destructive",
        });
        return;
      }

      // Cap uploads at 15 minutes so Azure usage stays predictable. We read the
      // duration in the browser; the file is not sent anywhere at this point.
      const url = URL.createObjectURL(file);
      const probe = new Audio();
      const accept = () => {
        setAudioBlob(file);
        setAudioUrl(url);
        setFileName(file.name);
      };
      const reject = (seconds: number) => {
        URL.revokeObjectURL(url);
        event.target.value = "";
        toast({
          title: "Recording is too long",
          description: `This file is ${formatTime(Math.round(seconds))} long. PowerED analyses up to ${MAX_RECORDING_SECONDS / 60} minutes. Please trim it and upload again.`,
          variant: "destructive",
        });
      };
      probe.preload = "metadata";
      probe.onloadedmetadata = () => {
        if (Number.isFinite(probe.duration) && probe.duration > MAX_RECORDING_SECONDS + UPLOAD_TOLERANCE_SECONDS) {
          reject(probe.duration);
        } else {
          accept();
        }
      };
      // If the browser can't read the length, the server size limit still applies.
      probe.onerror = accept;
      probe.src = url;
    }
  };

  const togglePlayback = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const clearAudio = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl(null);
    setFileName("");
    setIsPlaying(false);
    setRecordingTime(0);
  };

  const downloadAudio = () => {
    if (audioBlob && audioUrl) {
      const link = document.createElement("a");
      link.href = audioUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast({
        title: "Download Started",
        description: "Your recording is being saved to your device.",
      });
    }
  };

  const handleCategoryToggle = (categoryId: string) => {
    if (allCategoriesSelected) {
      // Switching from "all" to specific selection
      setAllCategoriesSelected(false);
      setSelectedCategories([categoryId]);
    } else {
      setSelectedCategories(prev => 
        prev.includes(categoryId)
          ? prev.filter(id => id !== categoryId)
          : [...prev, categoryId]
      );
    }
  };

  const handleAllCategoriesToggle = () => {
    setAllCategoriesSelected(!allCategoriesSelected);
    if (!allCategoriesSelected) {
      setSelectedCategories([]);
    }
  };

  const getSessionDetails = (): SessionDetails => ({
    learnerLevel,
    subject,
    selectedCategories: allCategoriesSelected 
      ? FEEDBACK_CATEGORIES.map(c => c.label)
      : selectedCategories.map(id => FEEDBACK_CATEGORIES.find(c => c.id === id)?.label || ""),
  });

  const handleFastFeedback = () => {
    if (audioBlob) {
      onFastFeedback(audioBlob, fileName, getSessionDetails());
    }
  };



  const renderDetailsForm = () => (
    <>
            <div className="w-full max-w-md space-y-5 pt-4 border-t border-border">
              <h3 className="font-semibold text-foreground text-center">Session Details (Optional)</h3>
              
              {/* Learner Level */}
              <div className="space-y-2">
                <Label htmlFor="learner-level">Learner Level</Label>
                <Select value={learnerLevel} onValueChange={setLearnerLevel}>
                  <SelectTrigger id="learner-level">
                    <SelectValue placeholder="Select learner level..." />
                  </SelectTrigger>
                  <SelectContent>
                    {LEARNER_LEVELS.map(level => (
                      <SelectItem key={level.value} value={level.value}>
                        {level.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Subject */}
              <div className="space-y-2">
                <Label htmlFor="subject">What were you teaching in this recording?</Label>
                <Input
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. 'Introducing fractions using visual models' or 'Persuasive writing — opening paragraphs for KS3'"
                />
                <p className="text-xs text-muted-foreground">Be specific — the more detail you give, the more accurate your feedback will be.</p>
              </div>

              {/* Feedback Categories */}
              <div className="space-y-3">
                <Label>Feedback Focus Areas</Label>
                <p className="text-sm text-muted-foreground">
                  Select specific areas for feedback, or leave as "All" for comprehensive feedback
                </p>
                
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="all-categories" 
                      checked={allCategoriesSelected}
                      onCheckedChange={handleAllCategoriesToggle}
                    />
                    <label 
                      htmlFor="all-categories" 
                      className="text-sm font-medium cursor-pointer"
                    >
                      All Categories (Comprehensive Feedback)
                    </label>
                  </div>
                  
                  <div className="pl-6 space-y-2 border-l-2 border-border ml-2">
                    {FEEDBACK_CATEGORIES.map(category => (
                      <div key={category.id} className="flex items-center space-x-2">
                        <Checkbox 
                          id={category.id}
                          checked={allCategoriesSelected || selectedCategories.includes(category.id)}
                          disabled={allCategoriesSelected}
                          onCheckedChange={() => handleCategoryToggle(category.id)}
                        />
                        <label 
                          htmlFor={category.id} 
                          className={`text-sm cursor-pointer ${allCategoriesSelected ? 'text-muted-foreground' : ''}`}
                        >
                          {category.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
    </>
  );

  const renderRecordingNotice = () => (
    <div className="relative w-full rounded-2xl bg-accent-soft p-6 pt-8 text-left shadow-lg sm:grid sm:grid-cols-[110px_1fr] sm:gap-6">
      <div aria-hidden="true" className="absolute -top-3 left-10 h-7 w-28 -rotate-3 rounded-sm bg-[#FFD93D]/90" />
      <Art name="stopwatch" className="mb-4 w-24 sm:mb-0" />
      <div className="space-y-3">
        <h3 className="text-2xl">{inputMode === "paste" ? "Before you paste" : "Before you record"}</h3>
        <ul className="space-y-2 text-base">
          {(inputMode === "paste"
            ? [
                "Only paste a transcript of a session your learners knew was being recorded.",
                "Your transcript is analysed to create your report and is not saved.",
              ]
            : [
                "Make sure your learners know this session is being recorded, for up to 15 minutes, to give you teaching feedback.",
                "Your recording is turned into text by Microsoft Azure (UK) and isn't kept. Only the text is analysed to create your report.",
              ]
          )
            .concat(["Don't include learners' full names, or any safeguarding or personal information, in what you share."])
            .map((t) => (
              <li key={t} className="flex gap-2.5">
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" className="mt-1 shrink-0">
                  <path d="M4 13L10 19L21 5" fill="none" stroke="#1F7A52" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>{t}</span>
              </li>
            ))}
        </ul>
        <div className="flex items-start gap-3 border-t-2 border-dashed border-[#E6D9B8] pt-4">
          <Checkbox
            id="recording-ack"
            checked={acknowledged}
            onCheckedChange={(v) => setAcknowledged(v === true)}
            className="mt-0.5 h-6 w-6 rounded-md"
          />
          <label htmlFor="recording-ack" className="cursor-pointer text-base font-medium leading-snug">
            {inputMode === "paste"
              ? "My learners knew this session was being recorded, and I'm following my setting's policy."
              : "My learners know this session is being recorded, and I'm following my setting's policy."}
          </label>
        </div>
      </div>
    </div>
  );

  const handleSubmitTranscript = () => {
    const text = pastedTranscript.trim();
    if (acknowledged && text.length >= MIN_TRANSCRIPT_CHARS && onTranscriptSubmit) {
      onTranscriptSubmit(text, getSessionDetails());
    }
  };

  const transcriptLength = pastedTranscript.trim().length;
  const transcriptTooShort = transcriptLength < MIN_TRANSCRIPT_CHARS;

  return (
    <div className="section-fade-in space-y-6">
      <div className="space-y-3">
        <h2 className="text-4xl sm:text-5xl">
          {inputMode === "paste" ? (
            <>Paste your <span className="hl">transcript</span></>
          ) : (
            <>Record or upload <span className="hl">your session</span></>
          )}
        </h2>
        <p className="max-w-xl text-lg">
          {inputMode === "paste"
            ? "Already have a transcript? Paste it in below"
            : "Record a live session (up to 15 minutes), upload an audio file, or paste a transcript"}
        </p>
      </div>

      {inputMode === "paste" ? (
        <div className="card-elevated p-8 space-y-6">
          <div className="flex flex-col items-center space-y-5">
            {renderRecordingNotice()}
            <div className="w-full max-w-md space-y-2">
              <Label htmlFor="pasted-transcript">Transcript</Label>
              <Textarea
                id="pasted-transcript"
                value={pastedTranscript}
                onChange={(e) => setPastedTranscript(e.target.value.slice(0, MAX_TRANSCRIPT_CHARS))}
                placeholder="Paste your transcript here. Timestamps are helpful but optional."
                className="min-h-[220px]"
              />
              <p className="text-xs text-muted-foreground">
                {transcriptLength === 0
                  ? `Paste at least ${MIN_TRANSCRIPT_CHARS} characters (up to ${MAX_TRANSCRIPT_CHARS.toLocaleString()}, about 15 minutes of speech).`
                  : transcriptTooShort
                  ? `A little more needed — ${MIN_TRANSCRIPT_CHARS - transcriptLength} more characters.`
                  : `${transcriptLength.toLocaleString()} / ${MAX_TRANSCRIPT_CHARS.toLocaleString()} characters`}
              </p>
            </div>
            {renderDetailsForm()}
            <div className="flex flex-wrap gap-3 justify-center pt-2">
              <Button onClick={() => { setInputMode("audio"); setPastedTranscript(""); }} variant="outline">
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
              <Button
                onClick={handleSubmitTranscript}
                variant="default"
                disabled={!acknowledged || transcriptTooShort}
              >
                <Zap className="w-4 h-4" />
                Get Fast Feedback
              </Button>
            </div>
          </div>
        </div>
      ) : !audioBlob ? (
        <div className="card-elevated p-8 space-y-6">
          {/* Recording Section */}
          <div className="flex flex-col items-center space-y-4">
            {!isRecording && renderRecordingNotice()}
            {isRecording ? (
              <>
                <div className="relative">
                  <div className="w-24 h-24 rounded-full bg-destructive/10 flex items-center justify-center">
                    <div className="w-20 h-20 rounded-full bg-destructive/20 flex items-center justify-center pulse-recording">
                      <Mic className="w-10 h-10 text-destructive" />
                    </div>
                  </div>
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-destructive text-destructive-foreground text-sm font-mono px-3 py-1 rounded-full">
                    {formatTime(recordingTime)} / {formatTime(MAX_RECORDING_SECONDS)}
                  </div>
                </div>
                <Button
                  onClick={stopRecording}
                  size="lg"
                  className="mt-6 bg-foreground hover:bg-foreground/90"
                >
                  <Square className="w-5 h-5" />
                  Stop Recording
                </Button>
              </>
            ) : (
              <>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="audio/*"
                  className="hidden"
                />
                <div className="grid w-full gap-6 sm:grid-cols-3">
                  {[
                    { art: "mic" as const, w: "w-20", t: "Record", d: "Record in the room. It stops by itself at 15 minutes.", cta: "Start recording", primary: true, icon: Mic, on: startRecording },
                    { art: "cassette" as const, w: "w-28", t: "Upload audio", d: "MP3, WAV, M4A, WebM or OGG, up to 15 minutes. The file isn't kept once it's turned into text.", cta: "Upload audio file", primary: false, icon: Upload, on: () => fileInputRef.current?.click() },
                    { art: "clipboard" as const, w: "w-20", t: "Paste a transcript", d: "Already have the words? Paste them in. Timestamps help but aren't needed.", cta: "Paste a transcript", primary: false, icon: ClipboardPaste, on: () => setInputMode("paste") },
                  ].map((o) => (
                    <div key={o.t} className="flex flex-col items-start gap-3 rounded-2xl bg-card p-5 shadow-lg">
                      <div className="flex h-28 items-end">
                        <Art name={o.art} className={o.w} />
                      </div>
                      <h3 className="text-xl">{o.t}</h3>
                      <p className="min-h-[4.5rem] text-sm text-muted-foreground">{o.d}</p>
                      <Button
                        onClick={o.on}
                        variant={o.primary ? "default" : "outline"}
                        disabled={!acknowledged}
                      >
                        <o.icon className="w-4 h-4" />
                        {o.cta}
                      </Button>
                    </div>
                  ))}
                </div>
                {!acknowledged && (
                  <p className="pen text-3xl text-primary">tick the box above to get started</p>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="card-elevated p-8 space-y-6">
          {/* Audio Preview */}
          <div className="flex flex-col items-center space-y-4">
            <div className="w-full max-w-md bg-secondary rounded-lg p-4 space-y-4">
              <div className="flex items-center gap-3">
                <Button
                  onClick={togglePlayback}
                  variant="outline"
                  size="icon"
                  className="flex-shrink-0"
                >
                  {isPlaying ? (
                    <Pause className="w-5 h-5" />
                  ) : (
                    <Play className="w-5 h-5" />
                  )}
                </Button>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{fileName}</p>
                  <p className="text-sm text-muted-foreground">
                    Ready for feedback
                  </p>
                </div>
              </div>
              <audio
                ref={audioRef}
                src={audioUrl || undefined}
                onEnded={() => setIsPlaying(false)}
                className="hidden"
              />
            </div>

            {renderDetailsForm()}

            <div className="flex flex-wrap gap-3 justify-center pt-4">
              <Button onClick={clearAudio} variant="outline">
                <Trash2 className="w-4 h-4" />
                Clear
              </Button>
              <Button onClick={downloadAudio} variant="outline">
                <Download className="w-4 h-4" />
                Save to Desktop
              </Button>
              <Button onClick={handleFastFeedback} variant="default">
                <Zap className="w-4 h-4" />
                Get Fast Feedback
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Tips */}
      <div className="rounded-2xl bg-secondary p-5">
        <h3 className="mb-2 text-lg">Recording tips</h3>
        <ul className="space-y-1 text-sm">
          <li>• Ensure a quiet environment for best transcription quality</li>
          <li>• Sessions of 8-12 minutes work best for detailed feedback</li>
          <li>• Speak clearly and at a natural pace</li>
          <li>• Position your device close to the main speaker</li>
        </ul>
      </div>
    </div>
  );
}
