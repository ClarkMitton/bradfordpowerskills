import { Art, type ArtName } from "@/components/brand/Art";

export type AnalysisMode = "quick" | "deep-dive" | "compare-sessions";
export type UserRole = "trainee" | "staff";

interface WelcomeScreenProps {
  onSelectMode: (mode: AnalysisMode) => void;
  onSelectRole?: (role: UserRole) => void;
  selectedRole?: UserRole | null;
}

export function WelcomeScreen({
  onSelectMode,
  onSelectRole,
  selectedRole = null,
}: WelcomeScreenProps) {

  const roleOptions: { id: UserRole; art: ArtName; tint: string; title: string; description: string; cta: string }[] = [
    {
      id: "trainee",
      art: "planner",
      tint: "bg-secondary",
      title: "Teacher Training",
      description: "Feedback aligned to the ITT & Early Career Framework, with your progression stage.",
      cta: "Start as Teacher Training",
    },
    {
      id: "staff",
      art: "stack",
      tint: "bg-accent",
      title: "Teaching staff",
      description: "Detailed feedback with star ratings and Ofsted-aligned assessment, and one clear next step.",
      cta: "Start as teaching staff",
    },
  ];

  const feedbackOptions = [
    {
      id: "quick" as const,
      enabled: true,
      art: "mic" as ArtName,
      title: "Audio Only Feedback",
      description: "Feedback on any teaching moment: a full lesson, a short activity, or a segment you want to reflect on.",
      details: ["Record up to 15 minutes, upload audio, or paste a transcript", "Delivery-focused feedback"],
      encouragement: "Use it any time you want a quick reflection on your delivery.",
    },
    {
      id: "deep-dive" as const,
      enabled: false, // hidden for now — flow and code are kept
      art: "book" as ArtName,
      title: "Deep Dive Feedback",
      description: "Feedback on how your delivery matched your plan — from lesson planning through to what happened in the room.",
      details: ["Audio recording", "Lesson plan"],
      encouragement: "Perfect for deep reflection — connect your planning, delivery, and student outcomes for powerful professional growth.",
    },
    {
      id: "compare-sessions" as const,
      enabled: true,
      art: "book" as ArtName,
      title: "Analyse My Development",
      description: "Upload two previous PowerED reports to see how your teaching has developed across sessions.",
      details: ["Upload two downloaded reports", "Identifies your earlier and later session automatically", "Generates a personalised teaching journey summary"],
      encouragement: "See what is now embedded in your practice, and pinpoint your next development focus.",
    },
  ];


  const visibleFeedbackOptions = feedbackOptions.filter((o) => o.enabled);

  const PrivacyNotice = () => (
    <div className="flex flex-col items-center gap-5 rounded-3xl px-8 py-7 text-center shadow-lg sm:flex-row sm:text-left" style={{ background: "#2B1E52" }}>
      <Art name="envelope" className="w-32 shrink-0" />
      <div className="space-y-1">
        <p className="font-heading text-2xl font-extrabold text-white">Your recording isn't kept.</p>
        <p className="text-base text-[#E6DFFF]">
          Audio is turned into text, then it's gone. Only the words are analysed to write your feedback, and your report is cleared when you close the browser.
        </p>
      </div>
    </div>
  );

  // Role selection (first step)
  if (!selectedRole && onSelectRole) {
    return (
      <div className="section-fade-in space-y-14">
        <section className="grid items-center gap-8 md:grid-cols-[1fr_1.05fr]">
          <div className="space-y-5">
            <p className="pen text-3xl text-primary">your personal teaching coach</p>
            <h1 className="text-5xl font-extrabold leading-[0.98] sm:text-6xl">
              Listen back.
              <br />
              <span className="hl">Try one thing.</span>
            </h1>
            <p className="max-w-md text-lg">
              Record up to 15 minutes of your teaching and get clear, kind feedback you can use in your very next lesson.
            </p>
          </div>
          <Art name="hero" label="A desk with a marked-up exercise book, a microphone, a cassette and a stopwatch" />
        </section>

        <section className="space-y-6">
          <h2 className="text-3xl">Which best describes you?</h2>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {roleOptions.map((option, index) => (
              <button
                key={option.id}
                onClick={() => onSelectRole(option.id)}
                className="group animate-fade-in rounded-3xl bg-card p-6 text-left shadow-lg transition-transform hover:-translate-y-0.5 sm:grid sm:grid-cols-[170px_1fr] sm:items-center sm:gap-6"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className={`mb-4 flex h-44 items-center justify-center rounded-2xl sm:mb-0 ${option.tint}`}>
                  <Art name={option.art} className="w-32" />
                </div>
                <div className="space-y-3">
                  <h3 className="text-3xl leading-tight">{option.title}</h3>
                  <p className="text-base text-muted-foreground">{option.description}</p>
                  <span className="inline-block rounded-xl bg-primary px-5 py-3 text-base font-semibold text-primary-foreground shadow-glow group-hover:bg-primary-hover">
                    {option.cta}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-3xl">How it works</h2>
          <ol className="grid gap-8 sm:grid-cols-3">
            {[
              { n: "1", art: "stopwatch" as ArtName, t: "Tell your learners", d: "Recording is for up to 15 minutes. Let your learners know before you start." },
              { n: "2", art: "clipboard" as ArtName, t: "Record or paste", d: "Record in the room, upload audio, or paste a transcript you already have." },
              { n: "3", art: "book" as ArtName, t: "Read your feedback", d: "Notes on what worked, what to make stronger, and one thing to try next." },
            ].map((step) => (
              <li key={step.n} className="space-y-3">
                <Art name={step.art} className="w-24" />
                <h3 className="text-xl">
                  <span className="hl">{step.n}</span> {step.t}
                </h3>
                <p className="text-sm text-muted-foreground">{step.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <PrivacyNotice />
      </div>
    );
  }

  // Mode selection (second step)
  return (
    <div className="section-fade-in space-y-10">
      <div className="space-y-3">
        <p className="pen text-3xl text-primary">
          {selectedRole === "trainee" ? "teacher training · ITT & Early Career Framework" : "teaching staff"}
        </p>
        <h2 className="text-4xl sm:text-5xl">
          What would you <span className="hl">like to do?</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {visibleFeedbackOptions.map((option, index) => (
          <button
            key={option.id}
            onClick={() => onSelectMode(option.id)}
            className="group animate-fade-in flex flex-col gap-4 rounded-3xl bg-card p-6 text-left shadow-lg transition-transform hover:-translate-y-0.5"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex h-36 items-end">
              <Art name={option.art} className="w-28" />
            </div>
            <h3 className="text-2xl">{option.title}</h3>
            <p className="text-base text-muted-foreground">{option.description}</p>
            <ul className="space-y-1.5">
              {option.details.map((detail, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="mt-0.5 shrink-0">
                    <path d="M4 13L10 19L21 5" fill="none" stroke="#1F7A52" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {detail}
                </li>
              ))}
            </ul>
            {option.encouragement && <p className="text-sm font-medium text-primary">{option.encouragement}</p>}
          </button>
        ))}
      </div>

      <PrivacyNotice />
    </div>
  );
}
