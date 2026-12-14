import { cn } from "@/lib/utils";

export type BadgeStatus = "booked" | "completed" | "cancelled" | "available" | "blocked";

const styles: Record<BadgeStatus, { label: string; cls: string; dot: string }> = {
  booked: { label: "Booked", cls: "bg-info-soft text-info border-info/20", dot: "bg-info" },
  completed: { label: "Completed", cls: "bg-success-soft text-success border-success/20", dot: "bg-success" },
  cancelled: { label: "Cancelled", cls: "bg-destructive-soft text-destructive border-destructive/20", dot: "bg-destructive" },
  available: { label: "Available", cls: "bg-success-soft text-success border-success/20", dot: "bg-success" },
  blocked: { label: "Blocked", cls: "bg-neutral-soft text-neutral-strong border-border", dot: "bg-muted-foreground" },
};

export function StatusBadge({ status, className }: { status: BadgeStatus; className?: string }) {
  const s = styles[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        s.cls,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", s.dot)} aria-hidden="true" />
      {s.label}
    </span>
  );
}
