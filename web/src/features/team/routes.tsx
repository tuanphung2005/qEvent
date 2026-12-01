import type { NavItem } from "@/app/nav-item";
import { routes as paths } from "@/lib/routes";
import type { RouteObject } from "react-router";
import { TeamPage } from "./pages/TeamPage";

export const routes: RouteObject[] = [{ path: paths.team(), element: <TeamPage /> }];

export const nav: NavItem[] = [
  {
    to: paths.team(),
    label: "Đội ngũ",
    icon: "users",
    roles: ["ORGANIZER"],
    order: 15,
  },
];
