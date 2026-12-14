import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { addDays, addWeeks, format, startOfWeek } from "date-fns";
import { ArrowDown, ArrowUp, CalendarDays, CalendarRange, ChevronLeft, ChevronRight, List, LogOut, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/clinic/Logo";
import { StatusBadge } from "@/components/clinic/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { allAppointmentsQuery, doctorsQuery, errorMessage, formatDateShort, formatTime, isSlotSelectable, slotAppointmentQuery, slotsQuery, todayISO, useCancelAppointment, useMoveAppointment, useSlotMutations, type Appointment, type Slot } from "@/lib/clinic";
import { filterAppointments, receptionSlotsQuery, slotEditError } from "@/lib/reception";

export function ReceptionPanel({ view }: { view: "today" | "appointments" | "schedules" }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  async function signOut() {
    await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); await navigate({ to: "/auth", replace: true });
  }
  const nav = [{ label: "Today", to: "/reception/today", icon: CalendarDays, view: "today" }, { label: "Schedules", to: "/reception/schedules", icon: CalendarRange, view: "schedules" }, { label: "Appointments", to: "/reception", icon: List, view: "appointments" }] as const;
  return <div className="min-h-screen bg-background md:grid md:grid-cols-[230px_1fr]">
    <aside className="border-b bg-card p-4 md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-b-0 md:border-r md:p-5">
      <Logo />
      <nav aria-label="Reception navigation" className="mt-5 flex flex-wrap gap-1 md:flex-1 md:flex-col">
        {nav.map(({ label, to, icon: Icon, view: item }) => <Button key={to} variant={item === view ? "secondary" : "ghost"} className="justify-start" asChild><Link to={to}><Icon />{label}</Link></Button>)}
        <Button variant="ghost" className="justify-start md:mt-auto" onClick={signOut}><LogOut />Sign Out</Button>
      </nav>
    </aside>
    <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">{view === "schedules" ? <Schedules /> : <Appointments today={view === "today"} />}</main>
  </div>;
}

function Choice({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return <Select value={value} onValueChange={onChange}><SelectTrigger aria-label={label} className="w-full sm:w-48"><SelectValue /></SelectTrigger><SelectContent>{children}</SelectContent></Select>;
}

function Appointments({ today }: { today: boolean }) {
  const { data: appts = [], isPending, error } = useQuery({ ...allAppointmentsQuery, refetchInterval: 10_000, refetchOnWindowFocus: true });
  const { data: doctors = [] } = useQuery(doctorsQuery);
  const [search, setSearch] = useState(""); const [status, setStatus] = useState("all"); const [date, setDate] = useState(today ? todayISO() : ""); const [doctor, setDoctor] = useState("all");
  const [sort, setSort] = useState(today ? "time" : "date"); const [ascending, setAscending] = useState(true); const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null); const [reassignTarget, setReassignTarget] = useState<Appointment | null>(null);
  const rows = filterAppointments(appts, search, status, date, doctor, sort, ascending);
  const pages = Math.max(1, Math.ceil(rows.length / 10)); const current = Math.min(page, pages);
  function order(key: string) { if (sort === key) setAscending(!ascending); else { setSort(key); setAscending(true); } setPage(1); }
  const columns = today ? [["time", "Time"], ["patient", "Patient"], ["doctor", "Doctor"], ["service", "Service"], ["status", "Status"]] : [["patient", "Patient"], ["doctor", "Doctor"], ["service", "Service"], ["date", "Date"], ["time", "Time"], ["status", "Status"]];
  function cell(a: Appointment, key: string) { if (key === "patient") return a.patient?.full_name || a.patient?.email || "—"; if (key === "doctor") return a.doctor?.full_name ?? "—"; if (key === "service") return a.service?.name ?? "—"; if (key === "date") return formatDateShort(a.date); if (key === "time") return formatTime(a.time); return <StatusBadge status={a.status} />; }
  return <>
    <h1 className="text-2xl font-semibold">{today ? "Today's Appointments" : "Appointments"}</h1>
    <p className="mt-1 text-sm text-muted-foreground">{today ? format(new Date(), "EEEE, MMMM d, yyyy") : "All clinic appointments"}</p>
    <div className="mt-6 flex flex-wrap gap-3">
      <div className="relative min-w-48 flex-1"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" /><Input aria-label="Search patient or doctor" placeholder="Search patient or doctor" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pl-9" /></div>
      <Input type="date" aria-label="Filter by date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} className="w-full sm:w-44" />
      <Choice label="Filter by status" value={status} onChange={(v) => { setStatus(v); setPage(1); }}><SelectItem value="all">All statuses</SelectItem><SelectItem value="booked">Booked</SelectItem><SelectItem value="completed">Completed</SelectItem><SelectItem value="cancelled">Cancelled</SelectItem></Choice>
      {today && <Choice label="Filter by doctor" value={doctor} onChange={(v) => { setDoctor(v); setPage(1); }}><SelectItem value="all">All doctors</SelectItem>{doctors.map((d) => <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>)}</Choice>}
    </div>
    {error && <p role="alert" className="mt-4 text-destructive">{errorMessage(error)}</p>}
    <div className="mt-4 overflow-x-auto rounded-xl border bg-card">
      <table className="w-full min-w-[760px] text-sm"><thead className="border-b bg-muted/50 text-left"><tr>{columns.map(([key = "", label]) => <th key={key} className="px-3 py-2" aria-sort={sort === key ? ascending ? "ascending" : "descending" : "none"}><Button variant="ghost" size="sm" className="px-1" onClick={() => order(key)}>{label}{sort === key && (ascending ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}</Button></th>)}<th className="px-4 py-3">Actions</th></tr></thead>
      <tbody>{rows.slice((current - 1) * 10, current * 10).map((a) => <tr key={a.id} className="border-b last:border-0">{columns.map(([key = ""]) => <td key={key} className="px-4 py-3">{cell(a, key)}</td>)}<td className="px-4 py-3">{a.status === "booked" ? <div className="flex gap-2">{!today && <Button size="sm" variant="outline" onClick={() => setReassignTarget(a)}>Reassign</Button>}<Button size="sm" variant="outline" className="text-destructive" onClick={() => setCancelTarget(a)}>Cancel</Button></div> : "—"}</td></tr>)}
      {!rows.length && <tr><td colSpan={columns.length + 1} className="px-4 py-12 text-center text-muted-foreground">{isPending ? "Loading appointments…" : "No appointments match your filters."}</td></tr>}</tbody></table>
    </div>
    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground"><span>{rows.length} appointments · Page {current} of {pages}</span><div className="flex gap-2"><Button variant="outline" size="icon" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft /></Button><Button variant="outline" size="icon" aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight /></Button></div></div>
    <CancelDialog appointment={cancelTarget} close={() => setCancelTarget(null)} />
    {reassignTarget && <ReassignDialog appointment={reassignTarget} close={() => setReassignTarget(null)} />}
  </>;
}

function CancelDialog({ appointment, close }: { appointment: Appointment | null; close: () => void }) {
  const cancel = useCancelAppointment();
  async function confirm() { if (!appointment) return; try { await cancel.mutateAsync(appointment.id); toast.success("Appointment cancelled", { description: "The time slot is available again." }); close(); } catch (e) { toast.error(errorMessage(e)); } }
  return <Dialog open={!!appointment} onOpenChange={(o) => { if (!o) close(); }}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Cancel appointment?</DialogTitle><DialogDescription>Cancelling this appointment will release its reserved time slot and make it available for other patients.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={close}>Go Back</Button><Button variant="destructive" loading={cancel.isPending} onClick={confirm}>Confirm Cancellation</Button></DialogFooter></DialogContent></Dialog>;
}

function ReassignDialog({ appointment, close }: { appointment: Appointment; close: () => void }) {
  const { data: doctors = [] } = useQuery(doctorsQuery);
  const from = todayISO(); const to = format(addDays(new Date(), 90), "yyyy-MM-dd");
  const { data: slots = [], isPending } = useQuery({ ...receptionSlotsQuery(from, to), refetchInterval: 10_000 });
  const candidates = doctors.filter((d) => d.id !== appointment.doctor_id && d.service_ids.includes(appointment.service_id) && slots.some((s) => s.doctor_id === d.id && isSlotSelectable(s)));
  const [doctorId, setDoctorId] = useState(""); const [slotId, setSlotId] = useState(""); const move = useMoveAppointment();
  const available = slots.filter((s) => s.doctor_id === doctorId && isSlotSelectable(s));
  async function confirm() { if (!slotId) return; try { await move.mutateAsync({ id: appointment.id, slotId }); toast.success("Patient will be notified"); close(); } catch (e) { toast.error(errorMessage(e)); } }
  return <Dialog open onOpenChange={(o) => { if (!o) close(); }}><DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Reassign appointment</DialogTitle><DialogDescription>{appointment.patient?.full_name} · {appointment.service?.name}<br />Current doctor: {appointment.doctor?.full_name}<br />{formatDateShort(appointment.date)} · {formatTime(appointment.time)}</DialogDescription></DialogHeader>
    {isPending ? <p>Loading available doctors…</p> : candidates.length === 0 ? <p className="text-sm text-muted-foreground">No other doctors have available times for this service.</p> : <><Choice label="New doctor" value={doctorId} onChange={(v) => { setDoctorId(v); setSlotId(""); }}>{candidates.map((d) => <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>)}</Choice><Choice label="New appointment time" value={slotId} onChange={setSlotId}>{available.map((s) => <SelectItem key={s.id} value={s.id}>{formatDateShort(s.date)} · {formatTime(s.start_time)}</SelectItem>)}</Choice></>}
    <DialogFooter><Button variant="outline" onClick={close}>Go Back</Button><Button disabled={!slotId} loading={move.isPending} onClick={confirm}>Confirm Reassignment</Button></DialogFooter>
  </DialogContent></Dialog>;
}

function Schedules() {
  const { data: doctors = [] } = useQuery(doctorsQuery);
  const [doctorId, setDoctorId] = useState(""); const activeDoctor = doctorId || doctors[0]?.id || "";
  const [week, setWeek] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const from = format(week, "yyyy-MM-dd"); const to = format(addDays(week, 6), "yyyy-MM-dd");
  const { data: slots = [], isPending, error } = useQuery({ ...slotsQuery(activeDoctor, from, to), refetchInterval: 10_000, refetchOnWindowFocus: true });
  const [edit, setEdit] = useState<Slot | "new" | null>(null); const [booked, setBooked] = useState<Slot | null>(null);
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-semibold">Schedules</h1><Button disabled={!activeDoctor} onClick={() => setEdit("new")}><Plus />Create Slot</Button></div>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><Choice label="Schedule doctor" value={activeDoctor} onChange={setDoctorId}>{doctors.map((d) => <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>)}</Choice><div className="flex items-center gap-3"><Button variant="outline" size="icon" aria-label="Previous week" onClick={() => setWeek(addWeeks(week, -1))}><ChevronLeft /></Button><span className="text-sm font-medium">{format(week, "MMM d")} – {format(addDays(week, 6), "MMM d, yyyy")}</span><Button variant="outline" size="icon" aria-label="Next week" onClick={() => setWeek(addWeeks(week, 1))}><ChevronRight /></Button></div></div>
    <div className="my-4 flex flex-wrap gap-3"><StatusBadge status="available" /><StatusBadge status="booked" /><StatusBadge status="blocked" /></div>
    {error && <p role="alert" className="text-destructive">{errorMessage(error)}</p>}
    {isPending ? <p className="py-12 text-center text-muted-foreground">Loading schedules…</p> : <div className="overflow-x-auto rounded-xl border bg-card"><div className="grid min-w-[1050px] grid-cols-7 divide-x">{days.map((day) => { const date = format(day, "yyyy-MM-dd"); const daySlots = slots.filter((s) => s.date === date); return <section key={date} className="min-w-0"><h2 className="border-b bg-muted/50 p-3 text-sm font-semibold">{format(day, "EEE, MMM d")}</h2><div className="min-h-64 space-y-2 p-2">{daySlots.map((s) => <Button key={s.id} variant="outline" className={`h-auto w-full flex-col items-start gap-2 p-3 ${s.status === "available" ? "border-success/30 bg-success-soft" : s.status === "booked" ? "border-info/30 bg-info-soft" : "bg-neutral-soft"}`} onClick={() => s.status === "booked" ? setBooked(s) : setEdit(s)}><span className="text-xs">{formatTime(s.start_time)} – {formatTime(s.end_time)}</span><StatusBadge status={s.status} /></Button>)}{daySlots.length === 0 && <p className="py-8 text-center text-xs text-muted-foreground">No slots</p>}</div></section>; })}</div></div>}
    {edit && <SlotDialog slot={edit === "new" ? null : edit} doctorId={activeDoctor} initialDate={from} close={() => setEdit(null)} />}
    {booked && <BookedSlotDialog slot={booked} close={() => setBooked(null)} />}
  </>;
}

function SlotDialog({ slot, doctorId, initialDate, close }: { slot: Slot | null; doctorId: string; initialDate: string; close: () => void }) {
  const [date, setDate] = useState(slot?.date ?? initialDate); const [start, setStart] = useState(slot?.start_time.slice(0, 5) ?? "09:00"); const [end, setEnd] = useState(slot?.end_time.slice(0, 5) ?? "09:30"); const [status, setStatus] = useState<"available" | "blocked">(slot?.status === "blocked" ? "blocked" : "available"); const [error, setError] = useState("");
  const mutations = useSlotMutations();
  async function save() { const problem = slotEditError(slot, date, start, end); if (problem) { setError(problem); return; } try { if (slot) await mutations.update.mutateAsync({ id: slot.id, date, start, end, status }); else await mutations.create.mutateAsync({ doctorId, date, start, end }); toast.success(slot ? "Slot updated" : "Slot created"); close(); } catch (e) { setError(errorMessage(e)); } }
  return <Dialog open onOpenChange={(o) => { if (!o) close(); }}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>{slot ? "Edit slot" : "Create available slot"}</DialogTitle><DialogDescription>{slot ? "Update the time or block this available slot." : "Add a new appointment time for this doctor."}</DialogDescription></DialogHeader>
    <label className="space-y-2 text-sm font-medium">Date<Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
    <div className="grid grid-cols-2 gap-3"><label className="space-y-2 text-sm font-medium">Start time<Input type="time" value={start} onChange={(e) => setStart(e.target.value)} /></label><label className="space-y-2 text-sm font-medium">End time<Input type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></label></div>
    {slot && <Choice label="Slot status" value={status} onChange={(v) => setStatus(v === "blocked" ? "blocked" : "available")}><SelectItem value="available">Available</SelectItem><SelectItem value="blocked">Blocked</SelectItem></Choice>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}<DialogFooter><Button variant="outline" onClick={close}>Go Back</Button><Button loading={mutations.create.isPending || mutations.update.isPending} onClick={save}>Save Slot</Button></DialogFooter>
  </DialogContent></Dialog>;
}

function BookedSlotDialog({ slot, close }: { slot: Slot; close: () => void }) {
  const { data: appointment, isPending, error } = useQuery(slotAppointmentQuery(slot.id));
  return <Dialog open onOpenChange={(o) => { if (!o) close(); }}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Booked appointment</DialogTitle><DialogDescription>This slot cannot be edited or blocked. Cancel or reassign its appointment first.</DialogDescription></DialogHeader>{error ? <p role="alert">{errorMessage(error)}</p> : isPending ? <p>Loading appointment…</p> : appointment ? <dl className="space-y-3 text-sm"><div><dt className="text-muted-foreground">Patient</dt><dd className="font-medium">{appointment.patient?.full_name}</dd></div><div><dt className="text-muted-foreground">Service</dt><dd>{appointment.service?.name}</dd></div><div><dt className="text-muted-foreground">Date & time</dt><dd>{formatDateShort(appointment.date)} · {formatTime(appointment.time)}</dd></div><StatusBadge status={appointment.status} /></dl> : <p>Appointment is no longer booked. Close to refresh.</p>}<DialogFooter><Button onClick={close}>Close</Button></DialogFooter></DialogContent></Dialog>;
}
