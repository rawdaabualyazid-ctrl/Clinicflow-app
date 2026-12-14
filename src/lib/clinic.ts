import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Service = Database["public"]["Tables"]["services"]["Row"];
export type Doctor = Database["public"]["Tables"]["doctors"]["Row"] & { service_ids: string[] };
export type Slot = Database["public"]["Tables"]["slots"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type AppointmentStatus = Database["public"]["Enums"]["appointment_status"];
export type SlotStatus = Database["public"]["Enums"]["slot_status"];
export type AppRole = Database["public"]["Enums"]["app_role"];

export const patientGenderOptions = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
] as const;
export type PatientGender = (typeof patientGenderOptions)[number]["value"];

export function isPatientGender(value: string | null | undefined): value is PatientGender {
  return patientGenderOptions.some((option) => option.value === value);
}

export type Appointment = Database["public"]["Tables"]["appointments"]["Row"] & {
  doctor: { id: string; full_name: string; specialty: string } | null;
  service: { id: string; name: string; icon: string } | null;
  patient: { id: string; full_name: string; email: string; phone: string | null } | null;
};

export const todayISO = () => format(new Date(), "yyyy-MM-dd");
export const formatTime = (t: string | null | undefined) => {
  if (!t) return "";
  const [h = "0", m = "0"] = t.split(":");
  const d = new Date(2000, 0, 1, Number(h), Number(m));
  return format(d, "h:mm a");
};
export const formatDateLong = (d: string) => format(parseISO(d), "EEEE, MMMM d, yyyy");
export const formatDateShort = (d: string) => format(parseISO(d), "EEE, MMM d");
export const formatPrice = (p: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(p);
export const initials = (name: string) =>
  name
    .replace(/^Dr\.\s*/, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

/** An appointment counts as active only while it is booked and not yet in the past. */
export function isUpcoming(a: Pick<Appointment, "status" | "date" | "time">, now = new Date()) {
  if (a.status !== "booked") return false;
  const dt = parseISO(`${a.date}T${a.time}`);
  return dt.getTime() >= now.getTime() - 30 * 60 * 1000;
}

/** Patients can select only future slots that are still available; booked and blocked slots stay disabled. */
export function isSlotSelectable(slot: Pick<Slot, "date" | "start_time" | "status">, now = new Date()) {
  if (slot.status !== "available") return false;
  return parseISO(`${slot.date}T${slot.start_time}`).getTime() > now.getTime();
}

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export type Me = { userId: string; email: string; role: AppRole; profile: Profile | null };

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async (): Promise<Me | null> => {
    const { data: u } = await supabase.auth.getUser();
    const user = u.user;
    if (!user) return null;
    const [{ data: roles, error: rErr }, { data: profile, error: pErr }] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", user.id),
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    ]);
    fail(rErr);
    fail(pErr);
    const role: AppRole = roles?.some((r) => r.role === "receptionist") ? "receptionist" : "patient";
    return { userId: user.id, email: user.email ?? "", role, profile: profile ?? null };
  },
  staleTime: 60_000,
});

export const servicesQuery = queryOptions({
  queryKey: ["services"],
  queryFn: async (): Promise<Service[]> => {
    const { data, error } = await supabase.from("services").select("*").order("name");
    fail(error);
    return data ?? [];
  },
  staleTime: 5 * 60_000,
});

export const doctorsQuery = queryOptions({
  queryKey: ["doctors"],
  queryFn: async (): Promise<Doctor[]> => {
    const { data, error } = await supabase.from("doctors").select("*, doctor_services(service_id)").order("full_name");
    fail(error);
    return (data ?? []).map(({ doctor_services, ...d }) => ({
      ...d,
      service_ids: (doctor_services ?? []).map((x) => x.service_id),
    }));
  },
  staleTime: 5 * 60_000,
});

export const slotsQuery = (doctorId: string | null, from: string, to: string) =>
  queryOptions({
    queryKey: ["slots", doctorId, from, to],
    enabled: !!doctorId,
    queryFn: async (): Promise<Slot[]> => {
      if (!doctorId) return [];
      const { data, error } = await supabase
        .from("slots")
        .select("*")
        .eq("doctor_id", doctorId)
        .gte("date", from)
        .lte("date", to)
        .order("date")
        .order("start_time");
      fail(error);
      return data ?? [];
    },
  });

const APPT_SELECT =
  "*, doctor:doctors(id, full_name, specialty), service:services(id, name, icon), patient:profiles(id, full_name, email, phone)";

export const myAppointmentsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["appointments", "mine", userId],
    queryFn: async (): Promise<Appointment[]> => {
      const { data, error } = await supabase
        .from("appointments")
        .select(APPT_SELECT)
        .eq("patient_id", userId)
        .order("date", { ascending: true })
        .order("time", { ascending: true });
      fail(error);
      return (data ?? []) as Appointment[];
    },
  });

export const allAppointmentsQuery = queryOptions({
  queryKey: ["appointments", "all"],
  queryFn: async (): Promise<Appointment[]> => {
    const { data, error } = await supabase
      .from("appointments")
      .select(APPT_SELECT)
      .order("date", { ascending: false })
      .order("time", { ascending: true });
    fail(error);
    return (data ?? []) as Appointment[];
  },
});

export const appointmentQuery = (id: string) =>
  queryOptions({
    queryKey: ["appointments", "one", id],
    queryFn: async (): Promise<Appointment | null> => {
      const { data, error } = await supabase.from("appointments").select(APPT_SELECT).eq("id", id).maybeSingle();
      fail(error);
      return (data as Appointment | null) ?? null;
    },
  });

export const slotAppointmentQuery = (slotId: string | null) =>
  queryOptions({
    queryKey: ["appointments", "slot", slotId],
    enabled: !!slotId,
    queryFn: async (): Promise<Appointment | null> => {
      if (!slotId) return null;
      const { data, error } = await supabase
        .from("appointments")
        .select(APPT_SELECT)
        .eq("slot_id", slotId)
        .eq("status", "booked")
        .maybeSingle();
      fail(error);
      return (data as Appointment | null) ?? null;
    },
  });

function useInvalidateBookings() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ["appointments"] });
    void qc.invalidateQueries({ queryKey: ["slots"] });
  };
}

export function useBookAppointment() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: async (v: { slotId: string; serviceId: string }) => {
      const { data, error } = await supabase.rpc("book_appointment", { _slot_id: v.slotId, _service_id: v.serviceId });
      fail(error);
      return data as string;
    },
    onSettled: invalidate,
  });
}

export function useCancelAppointment() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("cancel_appointment", { _appointment_id: id });
      fail(error);
    },
    onSettled: invalidate,
  });
}

export function useMoveAppointment() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: async (v: { id: string; slotId: string }) => {
      const { error } = await supabase.rpc("move_appointment", { _appointment_id: v.id, _new_slot_id: v.slotId });
      fail(error);
    },
    onSettled: invalidate,
  });
}

export function useCompleteAppointment() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("complete_appointment", { _appointment_id: id });
      fail(error);
    },
    onSettled: invalidate,
  });
}

export function useSlotMutations() {
  const qc = useQueryClient();
  const done = () => void qc.invalidateQueries({ queryKey: ["slots"] });
  const create = useMutation({
    mutationFn: async (v: { doctorId: string; date: string; start: string; end: string }) => {
      const { error } = await supabase
        .from("slots")
        .insert({ doctor_id: v.doctorId, date: v.date, start_time: v.start, end_time: v.end, status: "available" });
      if (error?.code === "23505") throw new Error("A slot already starts at that time for this doctor.");
      fail(error);
    },
    onSettled: done,
  });
  const update = useMutation({
    mutationFn: async (v: { id: string; date: string; start: string; end: string; status: SlotStatus }) => {
      const { error } = await supabase
        .from("slots")
        .update({ date: v.date, start_time: v.start, end_time: v.end, status: v.status })
        .eq("id", v.id);
      if (error?.code === "23505") throw new Error("A slot already starts at that time for this doctor.");
      fail(error);
    },
    onSettled: done,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("slots").delete().eq("id", id);
      fail(error);
    },
    onSettled: done,
  });
  return { create, update, remove };
}

export function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : "Something went wrong. Please try again.";
}

export function isEmailConfirmationError(error: unknown) {
  if (typeof error !== "object" || error === null) return false;
  const details = error as { code?: unknown; message?: unknown };
  const message = typeof details.message === "string" ? details.message.toLowerCase() : "";
  return details.code === "email_not_confirmed" || message.includes("email not confirmed");
}
