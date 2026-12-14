import { useMemo, useState } from "react";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { addDays, format } from "date-fns";
import { ArrowLeft, ArrowRight, CalendarCheck, Check, Clock, UserRound } from "lucide-react";
import { Avatar } from "@/components/clinic/DoctorAvatar";
import { PageHeader } from "@/components/clinic/PageHeader";
import { ServiceIcon } from "@/components/clinic/ServiceIcon";
import { SlotPicker } from "@/components/clinic/SlotPicker";
import { Button } from "@/components/ui/button";
import { doctorsQuery, errorMessage, formatDateLong, formatPrice, formatTime, meQuery, servicesQuery, slotsQuery, todayISO, useBookAppointment, type Doctor, type Service } from "@/lib/clinic";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/book")({
  validateSearch: (search): { service?: string; doctor?: string } => ({
    ...(typeof search["service"] === "string" ? { service: search["service"] } : {}),
    ...(typeof search["doctor"] === "string" ? { doctor: search["doctor"] } : {}),
  }),
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(servicesQuery), context.queryClient.ensureQueryData(doctorsQuery), context.queryClient.ensureQueryData(meQuery)]);
  },
  head: () => ({
    meta: [
      { title: "Book an Appointment | ClinicFlow" },
      { name: "description", content: "Choose a service, doctor, date, and time for your clinic visit." },
      { property: "og:title", content: "Book an Appointment | ClinicFlow" },
      { property: "og:description", content: "Book your next clinic visit in four simple steps." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BookingWizard,
});

const steps = ["Service", "Doctor", "Date & Time", "Review"];

function BookingWizard() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { data: doctors } = useSuspenseQuery(doctorsQuery);
  const { data: me } = useSuspenseQuery(meQuery);
  const [step, setStep] = useState(1);
  const [serviceId, setServiceId] = useState(search.service ?? "");
  const [doctorId, setDoctorId] = useState(search.doctor ?? "");
  const [date, setDate] = useState("");
  const [slotId, setSlotId] = useState("");
  const [error, setError] = useState("");
  const book = useBookAppointment();

  const service = services.find((item) => item.id === serviceId);
  const doctor = doctors.find((item) => item.id === doctorId);
  const eligibleDoctors = useMemo(() => serviceId ? doctors.filter((item) => item.service_ids.includes(serviceId)) : doctors, [doctors, serviceId]);
  const to = format(addDays(new Date(), 35), "yyyy-MM-dd");
  const slots = useQuery({ ...slotsQuery(doctorId || null, todayISO(), to), enabled: step === 3 && Boolean(doctorId) });
  const selectedSlot = slots.data?.find((slot) => slot.id === slotId);

  function chooseService(id: string) {
    setServiceId(id);
    if (doctor && !doctor.service_ids.includes(id)) setDoctorId("");
    setDate(""); setSlotId(""); setError("");
  }
  function chooseDoctor(id: string) { setDoctorId(id); setDate(""); setSlotId(""); setError(""); }
  function nextStep() {
    if (step === 1 && !serviceId) return setError("Choose a service to continue.");
    if (step === 2 && !doctorId) return setError("Choose a doctor to continue.");
    if (step === 3 && !selectedSlot) return setError("Choose an available date and time to continue.");
    setError(""); setStep((current) => Math.min(4, current + 1));
  }
  async function confirm() {
    if (!slotId || !serviceId) return;
    setError("");
    try {
      const id = await book.mutateAsync({ slotId, serviceId });
      await navigate({ to: "/confirmation/$appointmentId", params: { appointmentId: id } });
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Book an Appointment" description="Find a time that works for you in four simple steps." />
      <ol aria-label="Booking progress" className="mb-7 grid grid-cols-4 rounded-2xl border bg-card p-3 shadow-card sm:p-4">
        {steps.map((label, index) => {
          const number = index + 1;
          const active = step === number;
          const done = step > number;
          return <li key={label} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-center sm:text-left"><span className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold", done || active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{done ? <Check className="size-4" /> : number}</span><span className={cn("text-xs font-medium sm:text-sm", active ? "text-primary" : done ? "text-foreground" : "text-muted-foreground")}>{label}</span></li>;
        })}
      </ol>

      <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-7">
        {step === 1 && <ServiceStep services={services} selected={serviceId} onSelect={chooseService} />}
        {step === 2 && <DoctorStep doctors={eligibleDoctors} selected={doctorId} onSelect={chooseDoctor} service={service} />}
        {step === 3 && (
          <div><h2 className="text-xl font-semibold">Choose a date and time</h2><p className="mt-1 text-sm text-muted-foreground">Booked and unavailable times are disabled. All times are shown in your local timezone.</p><div className="mt-6"><SlotPicker slots={slots.data ?? []} selectedDate={date} selectedSlotId={slotId} onDateChange={(value) => { setDate(value); setSlotId(""); }} onSlotChange={setSlotId} isLoading={slots.isLoading} error={slots.error ? errorMessage(slots.error) : undefined} /></div></div>
        )}
        {step === 4 && service && doctor && selectedSlot && <ReviewStep service={service} doctor={doctor} date={selectedSlot.date} time={selectedSlot.start_time} patientName={me?.profile?.full_name ?? me?.email ?? ""} />}
        {error && <p role="alert" className="mt-5 rounded-lg bg-destructive-soft p-3 text-sm text-destructive">{error}</p>}
        <div className="mt-7 flex items-center justify-between gap-3 border-t pt-5">
          <Button variant="outline" onClick={() => { setStep((current) => Math.max(1, current - 1)); setError(""); }} disabled={step === 1 || book.isPending}><ArrowLeft />Back</Button>
          {step < 4 ? <Button onClick={nextStep}>Continue<ArrowRight /></Button> : <Button size="lg" onClick={confirm} loading={book.isPending} disabled={!selectedSlot}><CalendarCheck />Confirm Appointment</Button>}
        </div>
      </section>
      <p className="mt-4 text-center text-xs text-muted-foreground">Your appointment is reserved only after you confirm it on the final step.</p>
    </div>
  );
}

function ServiceStep({ services, selected, onSelect }: { services: Service[]; selected: string; onSelect: (id: string) => void }) {
  return <div><h2 className="text-xl font-semibold">What care do you need?</h2><p className="mt-1 text-sm text-muted-foreground">Select one service for this appointment.</p><div className="mt-6 grid gap-3 sm:grid-cols-2">{services.map((service) => <button key={service.id} type="button" aria-pressed={selected === service.id} onClick={() => onSelect(service.id)} className={cn("flex items-start gap-4 rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30", selected === service.id ? "border-primary bg-primary-soft ring-1 ring-primary" : "bg-card hover:border-primary/40")}><ServiceIcon icon={service.icon} {...(selected === service.id ? { className: "bg-card" } : {})} /><span className="min-w-0 flex-1"><span className="block font-semibold">{service.name}</span><span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">{service.description}</span><span className="mt-2 block text-sm font-medium text-primary">{formatPrice(service.price)} · {service.duration_minutes} min</span></span>{selected === service.id && <Check className="size-5 shrink-0 text-primary" />}</button>)}</div></div>;
}

function DoctorStep({ doctors, selected, onSelect, service }: { doctors: Doctor[]; selected: string; onSelect: (id: string) => void; service?: Service | undefined }) {
  return <div><h2 className="text-xl font-semibold">Choose your doctor</h2><p className="mt-1 text-sm text-muted-foreground">Showing doctors who offer {service?.name ?? "this service"}.</p><div className="mt-6 grid gap-3 sm:grid-cols-2">{doctors.map((doctor) => <button key={doctor.id} type="button" aria-pressed={selected === doctor.id} onClick={() => onSelect(doctor.id)} className={cn("rounded-2xl border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30", selected === doctor.id ? "border-primary bg-primary-soft ring-1 ring-primary" : "bg-card hover:border-primary/40")}><div className="flex items-center gap-3"><Avatar name={doctor.full_name} /><span className="min-w-0 flex-1"><span className="block font-semibold">{doctor.full_name}</span><span className="text-sm text-primary">{doctor.specialty}</span></span>{selected === doctor.id && <Check className="size-5 text-primary" />}</div><p className="mt-3 line-clamp-2 text-sm leading-6 text-muted-foreground">{doctor.description}</p></button>)}</div></div>;
}

function ReviewStep({ service, doctor, date, time, patientName }: { service: Service; doctor: Doctor; date: string; time: string; patientName: string }) {
  return <div><h2 className="text-xl font-semibold">Review your appointment</h2><p className="mt-1 text-sm text-muted-foreground">Check the details below, then confirm your booking.</p><div className="mt-6 overflow-hidden rounded-2xl border"><div className="flex items-center gap-4 bg-primary-soft p-5"><ServiceIcon icon={service.icon} className="bg-card" /><div><h3 className="font-semibold">{service.name}</h3><p className="text-sm text-muted-foreground">{doctor.full_name} · {doctor.specialty}</p></div></div><dl className="grid gap-5 p-5 sm:grid-cols-2"><div><dt className="flex items-center gap-2 text-xs text-muted-foreground"><CalendarCheck className="size-4" />Date</dt><dd className="mt-1 text-sm font-medium">{formatDateLong(date)}</dd></div><div><dt className="flex items-center gap-2 text-xs text-muted-foreground"><Clock className="size-4" />Time & duration</dt><dd className="mt-1 text-sm font-medium">{formatTime(time)} · {service.duration_minutes} minutes</dd></div><div><dt className="flex items-center gap-2 text-xs text-muted-foreground"><UserRound className="size-4" />Patient</dt><dd className="mt-1 text-sm font-medium">{patientName}</dd></div><div><dt className="text-xs text-muted-foreground">Appointment price</dt><dd className="mt-1 text-lg font-semibold text-primary">{formatPrice(service.price)}</dd></div></dl></div><p className="mt-4 rounded-xl bg-muted p-4 text-sm leading-6 text-muted-foreground">Please arrive 10 minutes early. You can cancel or reschedule from My Appointments if your plans change.</p></div>;
}
