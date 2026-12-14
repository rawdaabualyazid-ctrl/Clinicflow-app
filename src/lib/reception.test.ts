import { describe, expect, it } from "vitest";
import { filterAppointments, slotEditError } from "@/lib/reception";
import { isEmailConfirmationError, isPatientGender, isSlotSelectable, patientGenderOptions, type Appointment } from "@/lib/clinic";

const appointment = (id: string, date: string, status: Appointment["status"]): Appointment => ({
  id, date, status, time: "09:00:00", end_time: "09:30:00", patient_id: "p", doctor_id: "d", service_id: "s", slot_id: "slot", price: 100, notes: null, created_at: "", updated_at: "",
  patient: { id: "p", full_name: "Sarah Johnson", email: "patient@example.com", phone: null }, doctor: { id: "d", full_name: "Dr. Chen", specialty: "Care" }, service: { id: "s", name: "Consultation", icon: "stethoscope" },
});
describe("Reception rules", () => {
  it("filters a specific date, status, and doctor", () => {
    const rows = [appointment("one", "2026-12-10", "booked"), appointment("two", "2026-12-11", "booked"), appointment("three", "2026-12-10", "cancelled")];
    expect(filterAppointments(rows, "Sarah", "booked", "2026-12-10", "d", "date", true).map((a) => a.id)).toEqual(["one"]);
  });
  it("sorts appointment dates in either direction", () => {
    const rows = [appointment("later", "2026-12-11", "booked"), appointment("earlier", "2026-12-10", "booked")];
    expect(filterAppointments(rows, "", "all", "", "all", "date", true).map((a) => a.id)).toEqual(["earlier", "later"]);
    expect(filterAppointments(rows, "", "all", "", "all", "date", false).map((a) => a.id)).toEqual(["later", "earlier"]);
  });
  it("never allows blocking or editing a booked slot", () => {
    expect(slotEditError({ status: "booked" }, "2026-12-11", "09:00", "09:30")).toBe("This slot has a booked appointment. Cancel or reassign it first.");
    expect(slotEditError({ status: "available" }, "2026-12-11", "09:00", "09:30")).toBe("");
  });
  it("requires slot end time to follow its start", () => {
    expect(slotEditError(null, "2026-12-11", "10:00", "09:30")).toBe("End time must be after start time.");
  });
  it("offers only future available slots for reassignment", () => {
    const now = new Date("2026-12-10T08:00:00");
    expect(isSlotSelectable({ date: "2026-12-11", start_time: "09:00:00", status: "available" }, now)).toBe(true);
    expect(isSlotSelectable({ date: "2026-12-11", start_time: "09:00:00", status: "booked" }, now)).toBe(false);
    expect(isSlotSelectable({ date: "2026-12-11", start_time: "09:00:00", status: "blocked" }, now)).toBe(false);
  });
});

describe("Patient account form rules", () => {
  it("only accepts Male and Female gender values", () => {
    expect(patientGenderOptions.map((option) => option.value)).toEqual(["male", "female"]);
    expect(isPatientGender("male")).toBe(true);
    expect(isPatientGender("female")).toBe(true);
    expect(isPatientGender("non-binary")).toBe(false);
    expect(isPatientGender("other")).toBe(false);
    expect(isPatientGender(null)).toBe(false);
  });

  it("recognizes email confirmation errors so sign-in can offer a resend", () => {
    expect(isEmailConfirmationError({ code: "email_not_confirmed", message: "Email not confirmed" })).toBe(true);
    expect(isEmailConfirmationError(new Error("Email not confirmed"))).toBe(true);
    expect(isEmailConfirmationError(new Error("Invalid login credentials"))).toBe(false);
  });
});