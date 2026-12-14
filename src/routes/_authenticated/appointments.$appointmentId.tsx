import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, Clock, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { Avatar } from "@/components/clinic/DoctorAvatar";
import { CancelAppointmentDialog, RescheduleAppointmentDialog } from "@/components/clinic/AppointmentDialogs";
import { EmptyState } from "@/components/clinic/EmptyState";
import { InfoRow } from "@/components/clinic/Card";
import { PageHeader } from "@/components/clinic/PageHeader";
import { StatusBadge } from "@/components/clinic/StatusBadge";
import { Button } from "@/components/ui/button";
import { appointmentQuery, formatDateLong, formatPrice, formatTime, isUpcoming } from "@/lib/clinic";

export const Route = createFileRoute("/_authenticated/appointments/$appointmentId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(appointmentQuery(params.appointmentId)),
  head: () => ({
    meta: [
      { title: "Appointment Details | ClinicFlow" },
      { name: "description", content: "Review and manage your clinic appointment details." },
      { property: "og:title", content: "Appointment Details | ClinicFlow" },
      { property: "og:description", content: "Your clinic visit details and management options." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppointmentDetailsPage,
});

function AppointmentDetailsPage() {
  const { appointmentId } = Route.useParams();
  const { data: appointment } = useSuspenseQuery(appointmentQuery(appointmentId));
  const [cancelOpen, setCancelOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  if (!appointment) return <EmptyState title="Appointment not found" description="It may have been removed or belongs to another patient." action={<Button asChild><Link to="/appointments">Back to My Appointments</Link></Button>} />;
  const canChange = isUpcoming(appointment);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Appointment Details" description="Everything you need for your visit." crumbs={[{ label: "My Appointments" }, { label: "Details" }]} actions={<StatusBadge status={appointment.status} />} />
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="rounded-2xl border bg-card shadow-card">
          <div className="flex items-center gap-4 border-b p-5 sm:p-6"><Avatar name={appointment.doctor?.full_name ?? "Doctor"} size="lg" /><div><p className="text-sm text-primary">{appointment.service?.name}</p><h2 className="mt-0.5 text-lg font-semibold">{appointment.doctor?.full_name}</h2><p className="text-sm text-muted-foreground">{appointment.doctor?.specialty}</p></div></div>
          <div className="grid gap-6 p-5 sm:grid-cols-2 sm:p-6"><InfoRow icon={<CalendarDays />} label="Date" value={formatDateLong(appointment.date)} /><InfoRow icon={<Clock />} label="Time" value={`${formatTime(appointment.time)}${appointment.end_time ? `–${formatTime(appointment.end_time)}` : ""}`} /><InfoRow icon={<MapPin />} label="Location" value="ClinicFlow Medical Center" /><InfoRow icon={<UserRound />} label="Patient" value={appointment.patient?.full_name || "Patient"} /><InfoRow icon={<Mail />} label="Email" value={appointment.patient?.email || "Not provided"} /><InfoRow icon={<Phone />} label="Phone" value={appointment.patient?.phone || "Not provided"} /></div>
          {appointment.notes && <div className="border-t p-5 sm:px-6"><p className="text-xs text-muted-foreground">Appointment notes</p><p className="mt-2 text-sm leading-6">{appointment.notes}</p></div>}
          <div className="flex flex-wrap gap-2 border-t p-5 sm:px-6">{canChange && <Button onClick={() => setRescheduleOpen(true)}>Reschedule Appointment</Button>}{canChange && <Button variant="outline" className="text-destructive" onClick={() => setCancelOpen(true)}>Cancel Appointment</Button>}{appointment.status === "cancelled" && <Button asChild><Link to="/book" search={{ service: appointment.service_id }}>Book Again</Link></Button>}</div>
        </section>
        <aside className="space-y-6"><section className="rounded-2xl border bg-card p-5 shadow-card"><h2 className="font-semibold">Payment summary</h2><div className="mt-4 flex items-center justify-between text-sm"><span className="text-muted-foreground">{appointment.service?.name}</span><span className="font-semibold">{formatPrice(appointment.price)}</span></div><div className="mt-4 flex items-center justify-between border-t pt-4"><span className="text-sm font-medium">Total due at clinic</span><span className="text-lg font-semibold text-primary">{formatPrice(appointment.price)}</span></div></section><section className="rounded-2xl bg-primary-soft p-5"><h2 className="font-semibold text-primary-dark">Before your visit</h2><ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground"><li>Arrive 10 minutes early.</li><li>Bring your ID and insurance card.</li><li>Bring a list of current medications.</li></ul></section></aside>
      </div>
      <Button asChild variant="ghost" className="mt-6"><Link to="/appointments"><ArrowLeft />Back to My Appointments</Link></Button>
      <CancelAppointmentDialog appointment={appointment} open={cancelOpen} onOpenChange={setCancelOpen} />
      <RescheduleAppointmentDialog appointment={appointment} open={rescheduleOpen} onOpenChange={setRescheduleOpen} />
    </div>
  );
}
