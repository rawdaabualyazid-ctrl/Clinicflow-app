import { cn } from "@/lib/utils";
import { initials } from "@/lib/clinic";

const tones = [
  "bg-primary-soft text-primary-dark",
  "bg-info-soft text-info",
  "bg-warning-soft text-warning",
  "bg-success-soft text-success",
  "bg-destructive-soft text-destructive",
  "bg-neutral-soft text-neutral-strong",
];

export function Avatar({ name, size = "md", className }: { name: string; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 997;
  const tone = tones[h % tones.length];
  const sz = { sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-14 text-base", xl: "size-16 text-lg" }[size];
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold", sz, tone, className)}
    >
      {initials(name) || "?"}
    </span>
  );
}
