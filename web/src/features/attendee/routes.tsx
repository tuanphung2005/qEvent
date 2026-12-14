import { routes as paths } from "@/lib/routes";
import type { RouteObject } from "react-router";
import { CheckoutPage } from "./pages/CheckoutPage";
import { EventsPage } from "./pages/EventsPage";
import { MyAccountPage } from "./pages/MyAccountPage";
import { MyLivePage } from "./pages/MyLivePage";
import { MyLiveSessionPage } from "./pages/MyLiveSessionPage";
import { MyOrderPage } from "./pages/MyOrderPage";
import { MyOrdersPage } from "./pages/MyOrdersPage";
import { MyTicketPage } from "./pages/MyTicketPage";
import { MyTicketsPage } from "./pages/MyTicketsPage";
import { PaymentReturnPage } from "./pages/PaymentReturnPage";
import { PublicEventsPage } from "./pages/PublicEventsPage";

/** Reachable without a session; buying still needs an account. */
export const publicRoutes: RouteObject[] = [{ path: "/discover", element: <PublicEventsPage /> }];

/** Mounted by router.tsx inside RequireAttendee + AttendeeShell. */
export const attendeeRoutes: RouteObject[] = [
  { path: paths.myEvents(), element: <EventsPage /> },
  { path: "/my/events/:eventId", element: <CheckoutPage /> },
  { path: paths.myOrders(), element: <MyOrdersPage /> },
  { path: "/my/orders/:orderId", element: <MyOrderPage /> },
  { path: paths.paymentReturn(), element: <PaymentReturnPage /> },
  { path: paths.myTickets(), element: <MyTicketsPage /> },
  { path: "/my/tickets/:ticketId", element: <MyTicketPage /> },
  { path: paths.myLive(), element: <MyLivePage /> },
  { path: "/my/live/:sessionId", element: <MyLiveSessionPage /> },
  { path: paths.myAccount(), element: <MyAccountPage /> },
];
