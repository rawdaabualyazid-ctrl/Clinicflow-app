import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { CalendarDays, CalendarPlus, Home, LogOut, Stethoscope, type LucideIcon } from "lucide-react";
import { Avatar } from "@/components/clinic/DoctorAvatar";
import { Logo } from "@/components/clinic/Logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/clinic";
import { cn } from "@/lib/utils";

const navItems: { label: string; to: "/home" | "/services" | "/book" | "/appointments"; icon: LucideIcon }[] = [
  { label: "Home", to: "/home", icon: Home },
  { label: "Services", to: "/services", icon: Stethoscope },
  { label: "Book", to: "/book", icon: CalendarPlus },
  { label: "Appointments", to: "/appointments", icon: CalendarDays },
];

export function PatientShell() {
  const { data: me } = useSuspenseQuery(meQuery);
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  if (!me) return <Navigate to="/auth" replace />;

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  if (me.role !== "patient") return <Navigate to="/reception" replace />;

  const onIntake = location.pathname === "/intake";
  if (!me.profile?.intake_completed && !onIntake) return <Navigate to="/intake" replace />;
  if (me.profile?.intake_completed && onIntake) return <Navigate to="/home" replace />;
  if (onIntake) return <Outlet />;

  const name = me.profile?.full_name || me.email;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/home" aria-label="ClinicFlow patient home"><Logo /></Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/home" }}
                activeProps={{ className: "bg-primary-soft text-primary-dark" }}
                inactiveProps={{ className: "text-muted-foreground hover:bg-muted hover:text-foreground" }}
                className="rounded-lg px-3.5 py-2 text-sm font-medium transition-colors"
              >
                {item.label === "Book" ? "Book Appointment" : item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2.5 sm:flex">
              <Avatar name={name} size="sm" />
              <span className="max-w-36 truncate text-sm font-medium">{name}</span>
            </div>
            <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out" title="Sign out">
              <LogOut />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-6 sm:px-6 md:pb-12 md:pt-8 lg:px-8">
        <Outlet />
      </main>

      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="grid grid-cols-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/home" }}
                activeProps={{ className: "text-primary" }}
                inactiveProps={{ className: "text-muted-foreground" }}
                className="flex min-h-16 flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors"
              >
                <Icon className="size-5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function PatientPageLink({ to, children, className }: { to: "/home" | "/services" | "/book" | "/appointments"; children: React.ReactNode; className?: string }) {
  return <Link to={to} className={cn("text-sm font-medium text-primary hover:underline", className)}>{children}</Link>;
}
