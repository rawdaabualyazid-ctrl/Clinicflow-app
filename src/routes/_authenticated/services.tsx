import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarPlus, Clock } from "lucide-react";
import { Avatar } from "@/components/clinic/DoctorAvatar";
import { PageHeader } from "@/components/clinic/PageHeader";
import { ServiceIcon } from "@/components/clinic/ServiceIcon";
import { Button } from "@/components/ui/button";
import { doctorsQuery, formatPrice, servicesQuery } from "@/lib/clinic";

export const Route = createFileRoute("/_authenticated/services")({
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(servicesQuery), context.queryClient.ensureQueryData(doctorsQuery)]);
  },
  head: () => ({
    meta: [
      { title: "Services & Doctors | ClinicFlow" },
      { name: "description", content: "Explore clinic services, prices, doctors, and available days." },
      { property: "og:title", content: "Services & Doctors | ClinicFlow" },
      { property: "og:description", content: "Find the right clinic service and doctor for your next visit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ServicesPage,
});

const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function ServicesPage() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { data: doctors } = useSuspenseQuery(doctorsQuery);

  return (
    <>
      <PageHeader title="Services & Doctors" description="Choose the care you need and a doctor you feel comfortable with." actions={<Button asChild><Link to="/book"><CalendarPlus />Book Appointment</Link></Button>} />
      <section aria-labelledby="services-heading">
        <div className="mb-4"><h2 id="services-heading" className="text-lg font-semibold">Our services</h2><p className="mt-1 text-sm text-muted-foreground">Clear pricing, with no hidden booking fees.</p></div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <article key={service.id} className="flex flex-col rounded-2xl border bg-card p-5 shadow-card">
              <div className="flex items-start justify-between gap-3"><ServiceIcon icon={service.icon} /><span className="rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary-dark">{formatPrice(service.price)}</span></div>
              <h3 className="mt-4 font-semibold">{service.name}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{service.description}</p>
              <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="size-3.5" />{service.duration_minutes} minute appointment</p>
              <Button asChild className="mt-5 w-full" variant="secondary"><Link to="/book" search={{ service: service.id }}>Book This Service</Link></Button>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="doctors-heading">
        <div className="mb-4"><h2 id="doctors-heading" className="text-lg font-semibold">Meet our doctors</h2><p className="mt-1 text-sm text-muted-foreground">Experienced care, with appointment days shown for every doctor.</p></div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {doctors.map((doctor) => {
            const offered = services.filter((service) => doctor.service_ids.includes(service.id));
            return (
              <article key={doctor.id} className="rounded-2xl border bg-card p-5 shadow-card">
                <div className="flex items-center gap-4"><Avatar name={doctor.full_name} size="lg" /><div><h3 className="font-semibold">{doctor.full_name}</h3><p className="mt-0.5 text-sm text-primary">{doctor.specialty}</p></div></div>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">{doctor.description}</p>
                <div className="mt-4"><p className="text-xs font-medium text-muted-foreground">Available days</p><div className="mt-2 flex flex-wrap gap-1.5">{doctor.available_days.slice().sort().map((day) => <span key={day} className="rounded-md bg-muted px-2 py-1 text-xs font-medium text-neutral-strong">{dayNames[day]}</span>)}</div></div>
                <div className="mt-4 flex flex-wrap gap-1.5">{offered.map((service) => <span key={service.id} className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground">{service.name}</span>)}</div>
                <Button asChild variant="outline" className="mt-5 w-full"><Link to="/book" search={{ doctor: doctor.id }}>Book with {doctor.full_name.replace(/^Dr\.\s*/, "Dr. ")}</Link></Button>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
