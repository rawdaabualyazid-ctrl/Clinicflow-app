import { queryOptions } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { type Appointment, type Slot } from "@/lib/clinic";

export async function requireReceptionist() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw redirect({ to: "/auth" });
  const { data: roles, error: roleError } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
  if (roleError) throw new Error(roleError.message);
  if (!roles?.some((r) => r.role === "receptionist")) throw redirect({ to: "/home" });
}

export const receptionMeta = (title: string, description: string) => ({ meta: [
  { title: `${title} | ClinicFlow` }, { name: "description", content: description },
  { property: "og:title", content: `${title} | ClinicFlow` }, { property: "og:description", content: description },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] });

export function filterAppointments(rows: Appointment[], search: string, status: string, date: string, doctor: string, sort: string, ascending: boolean) {
  const term = search.trim().toLowerCase();
  const value = (a: Appointment) => sort === "patient" ? a.patient?.full_name ?? "" : sort === "doctor" ? a.doctor?.full_name ?? "" : sort === "service" ? a.service?.name ?? "" : sort === "status" ? a.status : sort === "time" ? a.time : `${a.date} ${a.time}`;
  return rows.filter((a) => (!date || a.date === date) && (status === "all" || a.status === status) && (doctor === "all" || a.doctor_id === doctor) && (!term || `${a.patient?.full_name ?? ""} ${a.patient?.email ?? ""} ${a.doctor?.full_name ?? ""}`.toLowerCase().includes(term)))
    .sort((a, b) => value(a).localeCompare(value(b)) * (ascending ? 1 : -1));
}

export function slotEditError(slot: Pick<Slot, "status"> | null, date: string, start: string, end: string) {
  if (slot?.status === "booked") return "This slot has a booked appointment. Cancel or reassign it first.";
  if (!date || !start || !end) return "Choose a date, start time and end time.";
  if (end <= start) return "End time must be after start time.";
  return "";
}

export const receptionSlotsQuery = (from: string, to: string) => queryOptions({
  queryKey: ["slots", "reception", from, to],
  queryFn: async (): Promise<Slot[]> => {
    const { data, error } = await supabase.from("slots").select("*").gte("date", from).lte("date", to).order("date").order("start_time");
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});