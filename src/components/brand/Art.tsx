import hero from "@/assets/brand/hero.svg?raw";
import mic from "@/assets/brand/mic.svg?raw";
import cassette from "@/assets/brand/cassette.svg?raw";
import clipboard from "@/assets/brand/clipboard.svg?raw";
import book from "@/assets/brand/book.svg?raw";
import envelope from "@/assets/brand/envelope.svg?raw";
import stopwatch from "@/assets/brand/stopwatch.svg?raw";
import planner from "@/assets/brand/planner.svg?raw";
import stack from "@/assets/brand/stack.svg?raw";
import tile from "@/assets/brand/tile.svg?raw";
import { cn } from "@/lib/utils";

const ART = { hero, mic, cassette, clipboard, book, envelope, stopwatch, planner, stack, tile };

export type ArtName = keyof typeof ART;

/**
 * PowerED paper-cut illustrations. Inlined (not <img>) so the brand fonts
 * apply to the handwritten labels. Source files are static, trusted assets
 * in src/assets/brand, never user content.
 */
export function Art({ name, className, label }: { name: ArtName; className?: string; label?: string }) {
  return (
    <div
      className={cn("art", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: ART[name] }}
    />
  );
}
