import { routes as paths } from "@/lib/routes";
import type { RouteObject } from "react-router";
import { MyAccountPage } from "./pages/MyAccountPage";
import { MyLivePage } from "./pages/MyLivePage";
import { MyLiveSessionPage } from "./pages/MyLiveSessionPage";
import { MyTicketPage } from "./pages/MyTicketPage";
import { MyTicketsPage } from "./pages/MyTicketsPage";

/** Mounted by router.tsx inside RequireAttendee + AttendeeShell. */
export const attendeeRoutes: RouteObject[] = [
  { path: paths.myTickets(), element: <MyTicketsPage /> },
  { path: "/my/tickets/:ticketId", element: <MyTicketPage /> },
  { path: paths.myLive(), element: <MyLivePage /> },
  { path: "/my/live/:sessionId", element: <MyLiveSessionPage /> },
  { path: paths.myAccount(), element: <MyAccountPage /> },
];
