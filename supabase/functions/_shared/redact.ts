// Data-minimisation for transcripts before they go to the AI model.
// Heuristic and deliberately cautious: it removes likely pupil names and
// sentences that look like a safeguarding disclosure, and reports what it
// found. It cannot catch everything, so the prompt also forbids quoting
// names or disclosures. Never log transcript text.

const NOT_NAMES = new Set(`Right Okay Ok Yes No Yeah Good Well Brilliant Lovely Excellent Wonderful Thank Thanks Miss Sir Mrs Mr Ms Year Everyone Everybody Class Please Now So Today Hands Next Quiet Silence Look Sorry Hello Hi Morning Afternoon Great Perfect Exactly Correct Nice Fine Absolutely Sure Alright Hmm Can Could Would Will Did Do And But Or Then Who What Why How When Where Which Listen Remember Stop Go Think Turn Show Tell Read Write Work Let Just Come Put Take Open Close Sit Stand Pick Give Make Try Keep Group Table Row Team Pair Partner Number Question Page Section Part Step Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December Britain England Scotland Wales Ireland Germany France Russia Italy Serbia Austria Hungary Belgium Spain Africa Asia Europe America Morocco Balkans London Bradford Yorkshire Holderness Christchurch Sarajevo English Maths Science History Geography Computing Scratch Standard Ofsted Teacher Student Students Pupils Learners Children Boys Girls First Second Third Finally Also Another Before After Once Fantastic Super Hang Hold Wait Careful Interesting Mind Anyway Instead Otherwise However Therefore Meanwhile Still Again Later Soon Ready Steady Both Either Neither Some Most Many Every Each All Any None Nobody Somebody Anybody Everything Anything Nothing Something Spot Actually Obviously Sometimes Usually Often Maybe Perhaps Probably Definitely`.split(/\s+/));

const NAME = "([A-Z][a-z]{2,})";
const isName = (w: string) => !NOT_NAMES.has(w) && !/(ly|ing|tion|ness)$/.test(w);

// Sentences that look like a pupil disclosing harm, abuse, neglect or self-harm.
const SAFEGUARDING =
  /\b(hit(s|ting)? me|hurt(s|ing)? me|beat(s|ing)? me|beaten|abus(e|ed|es|ing|ive)|touch(es|ed|ing)? me|molest\w*|rap(e|ed|ist)|sexual(ly)?|self[- ]?harm\w*|cut(ting)? myself|hurt(ing)? myself|kill(ing)? myself|suicid\w*|end my life|want(s)? to die|don'?t want to be here|not safe at home|(scared|afraid|frightened) (to go|of going) home|run(ning)? away from home|no food at home|bruis\w+|neglect\w*|groom(ing|ed)|county lines|(dad|mum|mom|stepdad|stepmum|step-dad|step-mum|uncle|brother|boyfriend|girlfriend|carer)\s+(hit|hits|hurt|hurts|beat|beats|shouts? at|touch\w*)|disclos\w+)\b/i;

export const REMOVED_MARKER = "[sensitive pupil content removed]";

export interface Redaction {
  text: string;
  safeguarding: boolean;
  namesRemoved: number;
  minutes: number;
  hasSpeakerLabels: boolean;
}

export function estimateMinutes(text: string): number {
  let last = 0;
  for (const m of text.matchAll(/\[(\d{1,3}):(\d{2})\]/g)) last = Math.max(last, +m[1] * 60 + +m[2]);
  if (last > 0) return last / 60;
  const words = text.split(/\s+/).filter(Boolean).length;
  return words / 150; // typical speaking pace
}

export function redactTranscript(input: string): Redaction {
  let safeguarding = false;
  let namesRemoved = 0;

  const lines = input.split("\n").map((line) => {
    const prefixMatch = line.match(/^(\[\d{1,3}:\d{2}\]\s*(?:Speaker \d+:\s*)?)/);
    const prefix = prefixMatch ? prefixMatch[1] : "";
    let body = line.slice(prefix.length);

    if (SAFEGUARDING.test(body)) {
      safeguarding = true;
      body = body.split(/(?<=[.!?])\s+/).map((s) => (SAFEGUARDING.test(s) ? REMOVED_MARKER : s)).join(" ");
    }

    const swap = (re: RegExp) => {
      body = body.replace(re, (whole, ...g) => {
        const name = g.find((x) => typeof x === "string" && /^[A-Z][a-z]{2,}$/.test(x));
        if (!name || !isName(name)) return whole;
        namesRemoved++;
        return whole.replace(name, "a student");
      });
    };
    swap(new RegExp(`,\\s+${NAME}(?=\\s*[?.!,])`, "g")); // "..., Kayleigh?"
    // "Marcus, you had..." (a name opening a direct address, not a list item or answer)
    swap(new RegExp(`(^|[.!?]\\s+)${NAME}(?=,\\s+(?:[Yy]ou|[Yy]our|[Cc]an|[Cc]ould|[Ww]hat|[Ww]hy|[Ww]hy|[Hh]ow|[Dd]o|[Dd]id|[Ww]ould|[Ww]ill|[Tt]ell|[Cc]ome|[Ss]top|[Ss]it|[Pp]lease|[Ss]tand|[Pp]ut|[Ss]how|[Rr]ead|[Hh]ave|[Aa]re|[Ii]s|I|[Tt]hank|[Ww]ell|[Tt]hat|[Tt]ry|[Gg]o|[Ll]et|[Gg]ive|[Pp]ass|[Tt]ake|[Ll]ook|[Ll]isten|[Ww]here|[Ww]ho|[Ww]hich)\\b)`, "g"));
    swap(new RegExp(`\\b(?:now|and|so|when|because|if|that|then)\\s+${NAME}\\s+(?:is|was|has|had|says|said|thinks|thought|keeps|wants|asked|did|does)\\b`, "g"));
    swap(new RegExp(`\\b(?:mate|friend|brother|sister|cousin|Mr|Mrs|Ms|Miss)\\s+${NAME}`, "g"));
    swap(new RegExp(`\\b${NAME}'s\\s+(?:pair|group|table|team|hand)\\b`, "g")); // "Priya's pair"

    return prefix + body;
  });

  const text = lines.join("\n");
  return { text, safeguarding, namesRemoved, minutes: estimateMinutes(input), hasSpeakerLabels: /Speaker \d+:/.test(input) };
}
