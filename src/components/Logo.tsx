import { cn } from "@/lib/utils";

export function Logo({
  size = "md",
  className,
}: {
  size?: "sm" | "md" | "lg" | "hero";
  className?: string;
}) {
  const sizes = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-3xl",
    hero: "text-5xl md:text-6xl",
  };

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span
        aria-hidden
        className={cn(
          "inline-flex items-center justify-center rounded-full bg-gradient-to-br from-rose to-gold text-white shadow-sm",
          size === "hero" ? "h-14 w-14 text-2xl" : size === "lg" ? "h-11 w-11 text-lg" : "h-9 w-9 text-sm"
        )}
      >
        G
      </span>
      <div className="leading-tight">
        <p className={cn("font-display font-semibold brand-mark", sizes[size])}>
          Glow &amp; Grins
        </p>
        {size === "hero" || size === "lg" ? (
          <p className="text-sm text-muted tracking-[0.18em] uppercase">Aesthetic Clinic</p>
        ) : null}
      </div>
    </div>
  );
}
