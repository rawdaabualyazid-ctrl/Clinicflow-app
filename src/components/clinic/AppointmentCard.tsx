import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { Avatar } from "@/components/clinic/DoctorAvatar";
import { CancelAppointmentDialog, RescheduleAppointmentDialog } from "@/components/clinic/AppointmentDialogs";
import { StatusBadge } from "@/components/clinic/StatusBadge";
import { Button } from "@/components/ui/button";
import { formatDateShort, formatPrice, formatTime, isUpcoming, type Appointment } from "@/lib/clinic";

export function AppointmentCard({ appointment }: { appointment: Appointment }) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const canChange = isUpcoming(appointment);

  return (
    <article className="rounded-2xl border bg-card p-5 shadow-card transition-shadow hover:shadow-raised">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <Avatar name={appointment.doctor?.full_name ?? "Doctor"} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold text-foreground">{appointment.service?.name ?? "Clinic appointment"}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">{appointment.doctor?.full_name} · {appointment.doctor?.specialty}</p>
            </div>
            <StatusBadge status={appointment.status} />
          </div>
          <div className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
            <span className="flex items-center gap-2"><CalendarDays className="size-4 text-primary" />{formatDateShort(appointment.date)}</span>
            <span className="flex items-center gap-2"><Clock className="size-4 text-primary" />{formatTime(appointment.time)}</span>
            <span className="flex items-center gap-2"><MapPin className="size-4 text-primary" />ClinicFlow Medical Center</span>
          </div>
        </div>
        <p className="text-lg font-semibold text-foreground sm:text-right">{formatPrice(appointment.price)}</p>
      </div>
      <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
        <Button asChild variant="outline" size="sm"><Link to="/appointments/$appointmentId" params={{ appointmentId: appointment.id }}>View Details</Link></Button>
        {canChange && <Button variant="secondary" size="sm" onClick={() => setRescheduleOpen(true)}>Reschedule</Button>}
        {canChange && <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive-soft hover:text-destructive" onClick={() => setCancelOpen(true)}>Cancel Appointment</Button>}
        {appointment.status === "cancelled" && <Button asChild variant="secondary" size="sm"><Link to="/book" search={{ service: appointment.service_id }}>Book Again</Link></Button>}
      </div>
      <CancelAppointmentDialog appointment={appointment} open={cancelOpen} onOpenChange={setCancelOpen} />
      <RescheduleAppointmentDialog appointment={appointment} open={rescheduleOpen} onOpenChange={setRescheduleOpen} />
    </article>
  );
}
