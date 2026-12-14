import { format, parseISO } from "date-fns";
import { CalendarDays, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/clinic/EmptyState";
import { formatTime, isSlotSelectable, type Slot } from "@/lib/clinic";
import { cn } from "@/lib/utils";

export function SlotPicker({
  slots,
  selectedDate,
  selectedSlotId,
  onDateChange,
  onSlotChange,
  isLoading = false,
  error,
}: {
  slots: Slot[];
  selectedDate: string;
  selectedSlotId: string;
  onDateChange: (date: string) => void;
  onSlotChange: (slotId: string) => void;
  isLoading?: boolean;
  error?: string | undefined;
}) {
  const dates = Array.from(new Set(slots.map((slot) => slot.date))).sort();
  const daySlots = slots.filter((slot) => slot.date === selectedDate);

  if (isLoading) {
    return (
      <div className="space-y-4" aria-label="Loading available appointments" aria-busy="true">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => <div key={i} className="h-[74px] animate-pulse rounded-xl bg-muted" />)}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />)}
        </div>
      </div>
    );
  }

  if (error) return <p role="alert" className="rounded-xl bg-destructive-soft p-4 text-sm text-destructive">{error}</p>;
  if (dates.length === 0) {
    return <EmptyState title="No appointment times yet" description="This doctor has no scheduled times in the next few weeks. Please choose another doctor." icon={<CalendarDays className="size-12 text-primary" />} />;
  }

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-3 flex items-center gap-2 text-sm font-semibold"><CalendarDays className="size-4 text-primary" /> Choose a date</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
          {dates.map((date) => {
            const parsed = parseISO(date);
            const selected = selectedDate === date;
            return (
              <button
                key={date}
                type="button"
                aria-pressed={selected}
                onClick={() => onDateChange(date)}
                className={cn(
                  "rounded-xl border bg-card px-2 py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
                  selected ? "border-primary bg-primary-soft text-primary-dark ring-1 ring-primary" : "hover:border-primary/40 hover:bg-primary-soft/50",
                )}
              >
                <span className="block text-xs font-medium text-muted-foreground">{format(parsed, "EEE")}</span>
                <span className="mt-0.5 block text-lg font-semibold">{format(parsed, "d")}</span>
                <span className="block text-[11px] text-muted-foreground">{format(parsed, "MMM")}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {selectedDate ? (
        <fieldset>
          <legend className="mb-3 flex items-center gap-2 text-sm font-semibold"><Clock className="size-4 text-primary" /> Choose a time</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {daySlots.map((slot) => {
              const selectable = isSlotSelectable(slot);
              const selected = selectedSlotId === slot.id;
              return (
                <Button
                  key={slot.id}
                  type="button"
                  variant={selected ? "default" : "outline"}
                  disabled={!selectable}
                  aria-pressed={selected}
                  onClick={() => onSlotChange(slot.id)}
                  className="h-auto min-h-14 flex-col gap-0.5 py-2.5"
                >
                  <span>{formatTime(slot.start_time)}</span>
                  {!selectable && <span className="text-[11px] font-normal opacity-75">{slot.status === "booked" ? "Booked" : slot.status === "blocked" ? "Unavailable" : "Past"}</span>}
                </Button>
              );
            })}
          </div>
          {daySlots.length === 0 && <p className="text-sm text-muted-foreground">No times are scheduled for this date.</p>}
        </fieldset>
      ) : (
        <p className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">Select a date above to see its appointment times.</p>
      )}
    </div>
  );
}
