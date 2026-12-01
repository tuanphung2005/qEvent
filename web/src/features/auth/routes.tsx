import { routes as paths } from "@/lib/routes";
import type { RouteObject } from "react-router";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";

/** Public by design: the console gate is RequireRole, /login sits outside it. */
export const publicRoutes: RouteObject[] = [
  { path: paths.login(), element: <LoginPage /> },
  { path: paths.register(), element: <RegisterPage /> },
];

export const nav = [];
