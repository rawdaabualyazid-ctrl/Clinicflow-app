import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, CalendarDays, CheckCircle2, Clock, MapPin, Phone, Stethoscope } from "lucide-react";
import { Avatar } from "@/components/clinic/DoctorAvatar";
import { EmptyState } from "@/components/clinic/EmptyState";
import { PageHeader } from "@/components/clinic/PageHeader";
import { ServiceIcon } from "@/components/clinic/ServiceIcon";
import { StatCard } from "@/components/clinic/Card";
import { StatusBadge } from "@/components/clinic/StatusBadge";
import { Button } from "@/components/ui/button";
import { formatDateLong, formatPrice, formatTime, isUpcoming, meQuery, myAppointmentsQuery, servicesQuery } from "@/lib/clinic";

export const Route = createFileRoute("/_authenticated/home")({
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  head: () => ({
    meta: [
      { title: "Patient Home | ClinicFlow" },
      { name: "description", content: "See your next visit and manage your ClinicFlow appointments." },
      { property: "og:title", content: "Patient Home | ClinicFlow" },
      { property: "og:description", content: "Your next appointment and clinic care at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PatientHome,
});

function PatientHome() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: appointments } = useSuspenseQuery(myAppointmentsQuery(me?.userId ?? ""));
  const { data: services } = useSuspenseQuery(servicesQuery);
  const upcoming = appointments.filter((appointment) => isUpcoming(appointment)).sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  const next = upcoming[0];
  const completed = appointments.filter((a) => a.status === "completed").length;
  const firstName = me?.profile?.full_name.split(" ")[0] || "there";

  return (
    <>
      <PageHeader
        title={`Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, ${firstName}`}
        description="Welcome to your patient portal. Here’s what’s happening with your care."
        actions={<Button asChild size="lg"><Link to="/book"><CalendarDays />Book Appointment</Link></Button>}
      />

      <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <section className="rounded-2xl border bg-card shadow-card">
          <div className="flex items-center justify-between border-b px-5 py-4 sm:px-6">
            <h2 className="font-semibold">Next Appointment</h2>
            <Link to="/appointments" className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">View all<ArrowRight className="size-4" /></Link>
          </div>
          {next ? (
            <div className="p-5 sm:p-6">
              <div className="rounded-2xl bg-primary-soft p-5 sm:p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <Avatar name={next.doctor?.full_name ?? "Doctor"} size="xl" className="bg-card" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{next.service?.name}</h3><StatusBadge status={next.status} /></div>
                    <p className="mt-1 text-sm text-muted-foreground">{next.doctor?.full_name} · {next.doctor?.specialty}</p>
                  </div>
                  <p className="text-xl font-semibold text-primary-dark">{formatPrice(next.price)}</p>
                </div>
                <div className="mt-6 grid gap-3 border-t border-primary/10 pt-5 text-sm sm:grid-cols-2">
                  <p className="flex items-center gap-2 font-medium"><CalendarDays className="size-4 text-primary" />{formatDateLong(next.date)}</p>
                  <p className="flex items-center gap-2 font-medium"><Clock className="size-4 text-primary" />{formatTime(next.time)}{next.end_time ? `–${formatTime(next.end_time)}` : ""}</p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button asChild><Link to="/appointments/$appointmentId" params={{ appointmentId: next.id }}>View Appointment Details</Link></Button>
                <Button asChild variant="outline"><Link to="/appointments">Manage Appointments</Link></Button>
              </div>
            </div>
          ) : (
            <EmptyState className="m-5 border-0 shadow-none" title="No upcoming appointments" description="When you’re ready, choose a service and find a time that suits you." action={<Button asChild><Link to="/book">Book Your First Appointment</Link></Button>} />
          )}
        </section>

        <aside className="rounded-2xl border bg-card p-5 shadow-card sm:p-6">
          <h2 className="font-semibold">Clinic information</h2>
          <p className="mt-1 text-sm text-muted-foreground">We’re here when you need us.</p>
          <div className="mt-6 space-y-5 text-sm">
            <div className="flex gap-3"><Clock className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="font-medium">Opening hours</p><p className="mt-1 leading-6 text-muted-foreground">Monday–Friday: 8:00 AM–6:00 PM<br />Saturday: 9:00 AM–2:00 PM<br />Sunday: Closed</p></div></div>
            <div className="flex gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="font-medium">Location</p><p className="mt-1 leading-6 text-muted-foreground">ClinicFlow Medical Center<br />125 Wellness Avenue</p></div></div>
            <div className="flex gap-3"><Phone className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="font-medium">Need help?</p><a href="tel:+15550102030" className="mt-1 block text-muted-foreground hover:text-primary">+1 (555) 010-2030</a></div></div>
          </div>
        </aside>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Upcoming appointments" value={upcoming.length} icon={<CalendarCheck />} tone="primary" />
        <StatCard label="Completed visits" value={completed} icon={<CheckCircle2 />} tone="success" />
        <StatCard label="Services available" value={services.length} icon={<Stethoscope />} tone="info" />
      </div>

      <section className="mt-8">
        <div className="mb-4 flex items-end justify-between"><div><h2 className="text-lg font-semibold">Explore our care services</h2><p className="mt-1 text-sm text-muted-foreground">Simple pricing and convenient appointment times.</p></div><Link to="/services" className="hidden text-sm font-medium text-primary hover:underline sm:block">View all services</Link></div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.slice(0, 3).map((service) => (
            <Link key={service.id} to="/book" search={{ service: service.id }} className="group flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-card transition-colors hover:border-primary/40">
              <ServiceIcon icon={service.icon} />
              <div className="min-w-0 flex-1"><h3 className="font-semibold group-hover:text-primary">{service.name}</h3><p className="mt-1 text-sm text-muted-foreground">{service.duration_minutes} min · {formatPrice(service.price)}</p></div>
              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
