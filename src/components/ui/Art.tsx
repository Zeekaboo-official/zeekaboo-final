// A toy illustration (src/lib/art.ts). The drawing is built only from fixed shapes in our own code: the product's
// "art" and "color" values just pick a drawing and colours from fixed lists, so nothing from the database is inserted.
import { art } from "@/lib/art";

export function Art({ name, color, className = "art" }: { name: string; color: string; className?: string }) {
  const svg = art(name, color);
  if (!svg) return null;
  return <span className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
}
