import type { LucideIcon } from "lucide-react";
import { NavLink } from "react-router";

export type MobileNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
};

/** One mobile bottom bar for every role: same height, labels, active state and safe area. */
export function MobileBottomNav({ items }: { items: MobileNavItem[] }) {
  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Điều hướng dưới"
      className="fixed inset-x-0 bottom-0 z-20 flex bg-card px-2 pb-[env(safe-area-inset-bottom)] shadow-float md:hidden"
    >
      {items.slice(0, 5).map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            [
              "flex h-16 flex-1 flex-col items-center justify-center gap-1 text-label",
              isActive ? "text-primary" : "text-muted-foreground",
            ].join(" ")
          }
        >
          <Icon className="size-5" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
