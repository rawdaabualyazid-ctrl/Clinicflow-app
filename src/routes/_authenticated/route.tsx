import { createFileRoute, redirect } from "@tanstack/react-router";
import { PatientShell } from "@/components/clinic/PatientShell";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/clinic";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: PatientShell,
});
