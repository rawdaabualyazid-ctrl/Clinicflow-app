import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { addMinutes, format, parseISO } from "date-fns";
import { CalendarCheck, CalendarDays, Check, Clock, Download, MapPin } from "lucide-react";
import { Avatar } from "@/components/clinic/DoctorAvatar";
import { EmptyState } from "@/components/clinic/EmptyState";
import { Button } from "@/components/ui/button";
import { appointmentQuery, formatDateLong, formatPrice, formatTime } from "@/lib/clinic";

export const Route = createFileRoute("/_authenticated/confirmation/$appointmentId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(appointmentQuery(params.appointmentId)),
  head: () => ({
    meta: [
      { title: "Booking Confirmed | ClinicFlow" },
      { name: "description", content: "Your ClinicFlow appointment is confirmed." },
      { property: "og:title", content: "Booking Confirmed | ClinicFlow" },
      { property: "og:description", content: "View your confirmed clinic appointment details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ConfirmationPage,
});

function ConfirmationPage() {
  const { appointmentId } = Route.useParams();
  const { data: appointment } = useSuspenseQuery(appointmentQuery(appointmentId));
  if (!appointment) return <EmptyState title="Appointment not found" description="This booking may no longer be available." action={<Button asChild><Link to="/appointments">Go to My Appointments</Link></Button>} />;

  function downloadCalendar() {
    if (!appointment) return;
    const start = parseISO(`${appointment.date}T${appointment.time}`);
    const end = appointment.end_time ? parseISO(`${appointment.date}T${appointment.end_time}`) : addMinutes(start, 30);
    const stamp = (value: Date) => format(value, "yyyyMMdd'T'HHmmss");
    const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ClinicFlow//Appointment//EN", "BEGIN:VEVENT", `UID:${appointment.id}@clinicflow.app`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${appointment.service?.name ?? "Clinic appointment"}`, `DESCRIPTION:Appointment with ${appointment.doctor?.full_name ?? "your doctor"}`, "LOCATION:ClinicFlow Medical Center", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "clinicflow-appointment.ics"; anchor.click(); URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-3xl py-2 sm:py-6">
      <div className="text-center"><span className="inline-flex size-20 items-center justify-center rounded-full bg-success-soft text-success"><Check className="size-10" strokeWidth={2.5} /></span><h1 className="mt-5 text-3xl font-semibold tracking-tight">Appointment confirmed!</h1><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">You’re all set, {appointment.patient?.full_name || "patient"}. Your appointment details are below.</p></div>
      <section className="mt-8 overflow-hidden rounded-2xl border bg-card shadow-raised">
        <div className="flex items-center gap-4 border-b bg-primary-soft p-6"><Avatar name={appointment.doctor?.full_name ?? "Doctor"} size="lg" className="bg-card" /><div><p className="text-sm text-muted-foreground">{appointment.service?.name}</p><h2 className="mt-0.5 text-lg font-semibold">{appointment.doctor?.full_name}</h2><p className="text-sm text-primary">{appointment.doctor?.specialty}</p></div></div>
        <div className="grid gap-6 p-6 sm:grid-cols-2">
          <div className="flex gap-3"><CalendarDays className="size-5 shrink-0 text-primary" /><div><p className="text-xs text-muted-foreground">Date</p><p className="mt-1 text-sm font-medium">{formatDateLong(appointment.date)}</p></div></div>
          <div className="flex gap-3"><Clock className="size-5 shrink-0 text-primary" /><div><p className="text-xs text-muted-foreground">Time</p><p className="mt-1 text-sm font-medium">{formatTime(appointment.time)}{appointment.end_time ? `–${formatTime(appointment.end_time)}` : ""}</p></div></div>
          <div className="flex gap-3"><MapPin className="size-5 shrink-0 text-primary" /><div><p className="text-xs text-muted-foreground">Location</p><p className="mt-1 text-sm font-medium">ClinicFlow Medical Center</p></div></div>
          <div className="flex gap-3"><CalendarCheck className="size-5 shrink-0 text-primary" /><div><p className="text-xs text-muted-foreground">Price</p><p className="mt-1 text-sm font-medium">{formatPrice(appointment.price)}</p></div></div>
        </div>
        <div className="border-t bg-muted/50 px-6 py-4 text-sm text-muted-foreground">Please arrive 10 minutes before your appointment and bring any relevant medical records.</div>
      </section>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row"><Button variant="outline" onClick={downloadCalendar}><Download />Add to Calendar</Button><Button asChild><Link to="/appointments">View My Appointments</Link></Button></div>
      <div className="mt-5 flex justify-center gap-5 text-sm"><Link to="/home" className="font-medium text-primary hover:underline">Back to Home</Link><Link to="/book" className="font-medium text-primary hover:underline">Book Another Appointment</Link></div>
    </div>
  );
}
