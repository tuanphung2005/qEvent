import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";
import { routes } from "@/lib/routes";
import { CalendarDays, LogOut, Radio, Receipt, Ticket, UserRound } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router";
import { MobileBottomNav } from "./mobile-bottom-nav";

const NAV = [
  { to: routes.myEvents(), label: "Sự kiện", icon: CalendarDays, end: true },
  { to: routes.myTickets(), label: "Vé", icon: Ticket, end: false },
  { to: routes.myOrders(), label: "Đơn hàng", icon: Receipt, end: false },
  { to: routes.myLive(), label: "Live", icon: Radio, end: false },
  { to: routes.myAccount(), label: "Tài khoản", icon: UserRound, end: true },
];

/** Attendee surface: tickets and live sessions, no organizer console chrome. */
export function AttendeeShell() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-20 border-b border-card-border bg-card">
        <div className="mx-auto flex h-14 w-full max-w-[760px] items-center gap-3 px-4">
          <Link to={routes.myTickets()} aria-label="qEvent" className="flex items-center gap-2">
            <img src="/icon-64.png" alt="" width={28} height={28} className="size-7 rounded-md" />
            <span className="text-sm font-semibold text-foreground">qEvent</span>
          </Link>
          <nav
            aria-label="Điều hướng khách tham dự"
            className="ml-auto hidden items-center gap-1 md:flex"
          >
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    [
                      "inline-flex h-9 items-center gap-1.5 rounded-control px-2.5 text-sm transition-colors",
                      isActive
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    ].join(" ")
                  }
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label={`Đăng xuất ${user?.fullName ?? ""}`}
            onClick={logout}
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[760px] px-4 pt-5 pb-20 md:pb-5">
        <Outlet />
      </main>

      <MobileBottomNav items={NAV} />
    </div>
  );
}
