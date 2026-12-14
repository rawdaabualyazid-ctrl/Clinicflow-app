import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ClipboardList, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/clinic/Field";
import { Logo } from "@/components/clinic/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage, isPatientGender, meQuery, patientGenderOptions, todayISO } from "@/lib/clinic";

export const Route = createFileRoute("/_authenticated/intake")({
  head: () => ({
    meta: [
      { title: "Patient Intake | ClinicFlow" },
      { name: "description", content: "Complete your patient details before booking clinic appointments." },
      { property: "og:title", content: "Patient Intake | ClinicFlow" },
      { property: "og:description", content: "A one-time health and contact details form for ClinicFlow patients." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: IntakePage,
});

function IntakePage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const profile = me?.profile;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [dob, setDob] = useState(profile?.date_of_birth ?? "");
  const initialGender = profile?.gender;
  const [gender, setGender] = useState(isPatientGender(initialGender) ? initialGender : "");
  const [allergies, setAllergies] = useState(profile?.allergies ?? "");
  const [conditions, setConditions] = useState(profile?.chronic_conditions ?? "");
  const [medications, setMedications] = useState(profile?.medications ?? "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!me || !profile) return setError("Your patient profile could not be loaded.");
    if (fullName.trim().length < 2) return setError("Enter your full name.");
    if (phone.trim().length < 7) return setError("Enter a valid phone number.");
    if (!dob) return setError("Enter your date of birth.");
    if (!gender) return setError("Select your gender.");
    setLoading(true);
    try {
      const { error: updateError } = await supabase.from("profiles").update({
        full_name: fullName.trim(), phone: phone.trim(), date_of_birth: dob, gender,
        allergies: allergies.trim() || null, chronic_conditions: conditions.trim() || null,
        medications: medications.trim() || null, intake_completed: true,
      }).eq("id", me.userId);
      if (updateError) throw updateError;
      await queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
      toast.success("Your patient profile is ready");
      await navigate({ to: "/home", replace: true });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen">
      <header className="border-b bg-card"><div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4"><Logo /><Button variant="ghost" size="sm" onClick={signOut}><LogOut />Sign out</Button></div></header>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <div className="mb-7 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary"><ClipboardList className="size-6" /></span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">Welcome to ClinicFlow</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Complete this one-time intake form so your care team has the right details. You can book appointments as soon as you finish.</p>
        </div>
        <form onSubmit={submit} noValidate className="rounded-2xl border bg-card p-5 shadow-card sm:p-8">
          <h2 className="text-lg font-semibold">Personal information</h2>
          <p className="mt-1 text-sm text-muted-foreground">Fields marked * are required.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field id="intake-name" label="Full name" required><Input id="intake-name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" /></Field>
            <Field id="intake-email" label="Email address"><Input id="intake-email" value={me?.email ?? ""} readOnly disabled /></Field>
            <Field id="intake-phone" label="Phone number" required><Input id="intake-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="e.g. +1 555 123 4567" /></Field>
            <Field id="intake-dob" label="Date of birth" required><Input id="intake-dob" type="date" max={todayISO()} value={dob} onChange={(e) => setDob(e.target.value)} autoComplete="bday" /></Field>
            <Field id="intake-gender" label="Gender" required className="sm:col-span-2">
              <Select value={gender} onValueChange={(value) => setGender(isPatientGender(value) ? value : "")}><SelectTrigger id="intake-gender" aria-label="Gender"><SelectValue placeholder="Select gender" /></SelectTrigger><SelectContent>{patientGenderOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent></Select>
            </Field>
          </div>
          <div className="my-7 border-t" />
          <h2 className="text-lg font-semibold">Health information</h2>
          <p className="mt-1 text-sm text-muted-foreground">Leave a field blank if it does not apply.</p>
          <div className="mt-6 space-y-5">
            <Field id="intake-allergies" label="Allergies" optional helper="Include medication, food, and environmental allergies."><Textarea id="intake-allergies" value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="e.g. Penicillin, peanuts" /></Field>
            <Field id="intake-conditions" label="Chronic conditions" optional><Textarea id="intake-conditions" value={conditions} onChange={(e) => setConditions(e.target.value)} placeholder="e.g. Asthma, diabetes" /></Field>
            <Field id="intake-medications" label="Current medications" optional helper="Include names and dosages if known."><Textarea id="intake-medications" value={medications} onChange={(e) => setMedications(e.target.value)} placeholder="e.g. Lisinopril 10 mg daily" /></Field>
          </div>
          {error && <p role="alert" className="mt-6 rounded-lg bg-destructive-soft p-3 text-sm text-destructive">{error}</p>}
          <Button type="submit" size="lg" className="mt-7 w-full" loading={loading}>Save & Continue to Home</Button>
          <p className="mt-4 text-center text-xs leading-5 text-muted-foreground">Your information is visible only to you and authorized clinic staff.</p>
        </form>
      </div>
    </main>
  );
}
