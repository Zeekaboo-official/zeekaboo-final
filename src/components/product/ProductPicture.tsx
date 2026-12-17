// Product picture: the first photo, or the cartoon drawing until a photo is uploaded.
import { Art } from "@/components/ui/Art";
import { tint } from "@/lib/art";

export function ProductPicture({ image, art, color, alt = "", className = "thumb", size = 120, eager = false }:
  { image?: string; art: string; color: string; alt?: string; className?: string; size?: number; eager?: boolean }) {
  return (
    <span className={className} style={{ ["--tint" as string]: image ? "#fff" : tint(color) }}>
      {image
        ? <img src={image} alt={alt} width={size} height={size} loading={eager ? "eager" : "lazy"} decoding="async" />
        : <Art name={art} color={color} />}
    </span>
  );
}
