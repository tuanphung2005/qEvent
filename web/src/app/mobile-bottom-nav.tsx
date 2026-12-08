import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { NavLink } from "react-router";

export type MobileNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
};

const ITEM_CLASS = "flex h-16 flex-1 flex-col items-center justify-center gap-1 text-label";

/** One mobile bottom bar for every role: same height, labels, active state and safe area. */
export function MobileBottomNav({ items }: { items: MobileNavItem[] }) {
  if (items.length === 0) return null;

  const visible = items.slice(0, 4);
  const overflow = items.slice(4);

  return (
    <nav
      aria-label="Điều hướng dưới"
      className="fixed inset-x-0 bottom-0 z-20 flex bg-card px-2 pb-[env(safe-area-inset-bottom)] shadow-float md:hidden"
    >
      {visible.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            [ITEM_CLASS, isActive ? "text-primary" : "text-muted-foreground"].join(" ")
          }
        >
          <Icon className="size-5" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
      {overflow.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              aria-label="Thêm màn hình"
              className={`${ITEM_CLASS} text-muted-foreground`}
            >
              <MoreHorizontal className="size-5" aria-hidden="true" />
              Thêm
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end" className="mb-2 w-56">
            {overflow.map(({ to, label, icon: Icon }) => (
              <DropdownMenuItem key={to} asChild>
                <NavLink to={to} className="flex items-center gap-2">
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </NavLink>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </nav>
  );
}
