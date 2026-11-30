import type { RouteObject } from "react-router";
import { JoinPage } from "./pages/JoinPage";

/** The invite preview is public by design; redemption checks the signed-in role. */
export const publicRoutes: RouteObject[] = [{ path: "/join/:code", element: <JoinPage /> }];

export const nav = [];
