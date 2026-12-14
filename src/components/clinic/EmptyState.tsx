import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" className={cn("h-28 w-auto", className)} aria-hidden="true">
      <ellipse cx="80" cy="108" rx="56" ry="6" className="fill-muted" />
      <rect x="34" y="22" width="92" height="76" rx="12" className="fill-card stroke-border" strokeWidth="2" />
      <rect x="34" y="22" width="92" height="20" rx="12" className="fill-primary-soft" />
      <rect x="34" y="34" width="92" height="8" className="fill-primary-soft" />
      <rect x="54" y="14" width="6" height="16" rx="3" className="fill-primary" />
      <rect x="100" y="14" width="6" height="16" rx="3" className="fill-primary" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <rect key={`${r}-${c}`} x={46 + c * 18} y={52 + r * 14} width="12" height="8" rx="2" className={r === 1 && c === 2 ? "fill-primary" : "fill-muted"} />
        )),
      )}
      <circle cx="122" cy="88" r="14" className="fill-primary" />
      <path d="M116 88l4 4 8-8" className="stroke-primary-foreground" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-dashed bg-card px-6 py-12 text-center", className)}>
      {icon ?? <EmptyIllustration />}
      <h3 className="mt-5 text-lg font-semibold text-foreground">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
