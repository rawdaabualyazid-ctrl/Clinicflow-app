import { Baby, HeartPulse, Smile, Sparkles, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";

const map = { stethoscope: Stethoscope, smile: Smile, "heart-pulse": HeartPulse, sparkles: Sparkles, baby: Baby };

export function ServiceIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = map[icon as keyof typeof map] ?? Stethoscope;
  return (
    <span className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary", className)}>
      <Icon className="size-5" aria-hidden="true" />
    </span>
  );
}
