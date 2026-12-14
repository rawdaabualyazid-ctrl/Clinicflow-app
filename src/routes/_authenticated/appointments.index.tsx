import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CalendarPlus } from "lucide-react";
import { AppointmentCard } from "@/components/clinic/AppointmentCard";
import { EmptyState } from "@/components/clinic/EmptyState";
import { PageHeader } from "@/components/clinic/PageHeader";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isUpcoming, meQuery, myAppointmentsQuery } from "@/lib/clinic";

type Tab = "upcoming" | "past" | "cancelled";

export const Route = createFileRoute("/_authenticated/appointments/")({
  validateSearch: (search): { tab?: Tab } => search["tab"] === "past" || search["tab"] === "cancelled" || search["tab"] === "upcoming" ? { tab: search["tab"] } : {},
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me) await context.queryClient.ensureQueryData(myAppointmentsQuery(me.userId));
  },
  head: () => ({
    meta: [
      { title: "My Appointments | ClinicFlow" },
      { name: "description", content: "View, cancel, and reschedule your ClinicFlow appointments." },
      { property: "og:title", content: "My Appointments | ClinicFlow" },
      { property: "og:description", content: "Manage all your upcoming and past clinic visits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppointmentsPage,
});

function AppointmentsPage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: appointments } = useSuspenseQuery(myAppointmentsQuery(me?.userId ?? ""));
  const search = Route.useSearch();
  const navigate = useNavigate();
  const tab = search.tab ?? "upcoming";
  const upcoming = appointments.filter((appointment) => isUpcoming(appointment));
  const past = appointments.filter((a) => a.status === "completed" || (a.status === "booked" && !isUpcoming(a)));
  const cancelled = appointments.filter((a) => a.status === "cancelled");
  const groups = { upcoming, past, cancelled };
  const visible = groups[tab];

  return (
    <>
      <PageHeader title="My Appointments" description="Keep track of your visits, cancel, or choose a new time." actions={<Button asChild><Link to="/book"><CalendarPlus />Book Appointment</Link></Button>} />
      <Tabs value={tab} onValueChange={(value) => void navigate({ to: "/appointments", search: { tab: value as Tab } })}>
        <TabsList className="grid h-11 w-full max-w-lg grid-cols-3"><TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger><TabsTrigger value="past">Past ({past.length})</TabsTrigger><TabsTrigger value="cancelled">Cancelled ({cancelled.length})</TabsTrigger></TabsList>
      </Tabs>
      <div className="mt-6 space-y-4">
        {visible.map((appointment) => <AppointmentCard key={appointment.id} appointment={appointment} />)}
      </div>
      {visible.length === 0 && <EmptyState className="mt-6" title={tab === "upcoming" ? "No upcoming appointments" : tab === "past" ? "No past appointments" : "No cancelled appointments"} description={tab === "upcoming" ? "Book a visit and it will appear here with all its details." : tab === "past" ? "Your completed visits will appear here." : "Appointments you cancel will appear here for reference."} action={tab === "upcoming" ? <Button asChild><Link to="/book">Book an Appointment</Link></Button> : undefined} />}
    </>
  );
}
