import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { addDays, format } from "date-fns";
import { AlertTriangle, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { SlotPicker } from "@/components/clinic/SlotPicker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { errorMessage, formatDateLong, formatTime, slotsQuery, todayISO, useCancelAppointment, useMoveAppointment, type Appointment } from "@/lib/clinic";

export function CancelAppointmentDialog({ appointment, open, onOpenChange }: { appointment: Appointment; open: boolean; onOpenChange: (open: boolean) => void }) {
  const cancel = useCancelAppointment();
  const [error, setError] = useState("");

  async function confirmCancel() {
    setError("");
    try {
      await cancel.mutateAsync(appointment.id);
      toast.success("Appointment cancelled", { description: "The time slot is available for another patient." });
      onOpenChange(false);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <span className="mb-2 inline-flex size-11 items-center justify-center rounded-full bg-destructive-soft text-destructive"><AlertTriangle className="size-5" /></span>
          <DialogTitle>Cancel this appointment?</DialogTitle>
          <DialogDescription>
            Your {appointment.service?.name ?? "appointment"} with {appointment.doctor?.full_name ?? "your doctor"} on {formatDateLong(appointment.date)} at {formatTime(appointment.time)} will be cancelled. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="rounded-lg bg-destructive-soft p-3 text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={cancel.isPending}>Keep Appointment</Button>
          <Button variant="destructive" loading={cancel.isPending} onClick={confirmCancel}>Confirm Cancellation</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RescheduleAppointmentDialog({ appointment, open, onOpenChange }: { appointment: Appointment; open: boolean; onOpenChange: (open: boolean) => void }) {
  const move = useMoveAppointment();
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [error, setError] = useState("");
  const to = format(addDays(new Date(), 35), "yyyy-MM-dd");
  const slots = useQuery({ ...slotsQuery(appointment.doctor_id, todayISO(), to), enabled: open });

  useEffect(() => {
    if (open) {
      setSelectedDate("");
      setSelectedSlotId("");
      setError("");
    }
  }, [open]);

  async function confirmMove() {
    if (!selectedSlotId) return;
    setError("");
    try {
      await move.mutateAsync({ id: appointment.id, slotId: selectedSlotId });
      toast.success("Appointment rescheduled", { description: "Your previous time was released and the new time is booked." });
      onOpenChange(false);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <span className="mb-2 inline-flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary"><CalendarClock className="size-5" /></span>
          <DialogTitle>Reschedule appointment</DialogTitle>
          <DialogDescription>Choose a new time with {appointment.doctor?.full_name ?? "the same doctor"}. Your current time will be released after the change is confirmed.</DialogDescription>
        </DialogHeader>
        <SlotPicker
          slots={slots.data ?? []}
          selectedDate={selectedDate}
          selectedSlotId={selectedSlotId}
          onDateChange={(date) => { setSelectedDate(date); setSelectedSlotId(""); }}
          onSlotChange={setSelectedSlotId}
          isLoading={slots.isLoading}
          error={slots.error ? errorMessage(slots.error) : undefined}
        />
        {error && <p role="alert" className="rounded-lg bg-destructive-soft p-3 text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={move.isPending}>Keep Current Time</Button>
          <Button loading={move.isPending} disabled={!selectedSlotId} onClick={confirmMove}>Confirm Reschedule</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
