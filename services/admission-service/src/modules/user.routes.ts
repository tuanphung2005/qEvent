import type { Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { Elysia, t } from "elysia";
import type { Deps } from "../deps";
import { createJwtAuth, deriveCurrentUser } from "../lib/auth";
import { fail } from "../lib/http";
import { InfraError } from "../services/event-client";

const role = t.Optional(t.Union([t.Literal("HOST"), t.Literal("STAFF"), t.Literal("ORGANIZER"), t.Literal("ATTENDEE")]));
const managedRole = t.Union([t.Literal("HOST"), t.Literal("STAFF")]);
const idParams = t.Object({ id: t.String({ minLength: 1 }) });

/**
 * Organizer-only account picker. Used when assigning a HOST to an event; it
 * never returns password hashes or other credentials.
 */
export function userRoutes(deps: Deps, secret: string) {
  return new Elysia({ tags: ["users"] })
    .use(createJwtAuth(secret))
    .derive(deriveCurrentUser)
    .get(
      "/api/users",
      async ({ currentUser, query, set }) => {
        if (!currentUser) {
          return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        }
        if (currentUser.role !== "ORGANIZER") {
          return fail(set, 403, "FORBIDDEN", "Organizer role is required");
        }

        const users = await deps.prisma.user.findMany({
          where: query.role ? { role: query.role as Role } : undefined,
          select: { id: true, email: true, fullName: true, role: true },
          orderBy: { fullName: "asc" },
        });
        return { users };
      },
      { query: t.Object({ role }) }
    )
    .post(
      "/api/users",
      async ({ body, currentUser, set }) => {
        if (!currentUser) {
          return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        }
        if (currentUser.role !== "ORGANIZER") {
          return fail(set, 403, "FORBIDDEN", "Organizer role is required");
        }

        const email = body.email.trim().toLowerCase();
        const fullName = body.fullName.trim();
        if (!email || !fullName) {
          return fail(set, 422, "INVALID_INPUT", "Email and full name are required");
        }
        const passwordHash = await bcrypt.hash(body.password, 10);

        try {
          const user = await deps.prisma.user.create({
            data: { email, fullName, passwordHash, role: body.role },
            select: { id: true, email: true, fullName: true, role: true },
          });
          set.status = 201;
          return { user };
        } catch (error) {
          if ((error as { code?: string } | null)?.code === "P2002") {
            return fail(set, 409, "EMAIL_TAKEN", "Email is already registered");
          }
          throw error;
        }
      },
      {
        body: t.Object({
          email: t.String({ format: "email", minLength: 3 }),
          password: t.String({ minLength: 8 }),
          fullName: t.String({ minLength: 1 }),
          role: managedRole,
        }),
      }
    )
    .get(
      "/api/users/:id/assignments",
      async ({ currentUser, params, set }) => {
        if (!currentUser) {
          return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        }
        if (currentUser.role !== "ORGANIZER") {
          return fail(set, 403, "FORBIDDEN", "Organizer role is required");
        }

        const user = await deps.prisma.user.findUnique({
          where: { id: params.id },
          select: { id: true, role: true },
        });
        if (!user) {
          return fail(set, 404, "USER_NOT_FOUND", "User was not found");
        }
        if (user.role !== "HOST" && user.role !== "STAFF") {
          return fail(set, 403, "FORBIDDEN", "Only HOST or STAFF accounts can be removed");
        }

        try {
          const result = await deps.eventClient.listUserAssignments(user.id);
          if (result.status >= 200 && result.status < 300) return result.body;
        } catch (error) {
          if (!(error instanceof InfraError)) throw error;
        }
        return fail(
          set,
          503,
          "USER_ASSIGNMENTS_UNAVAILABLE",
          "Event assignments could not be loaded"
        );
      },
      { params: idParams }
    )
    .delete(
      "/api/users/:id",
      async ({ currentUser, params, set }) => {
        if (!currentUser) {
          return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        }
        if (currentUser.role !== "ORGANIZER") {
          return fail(set, 403, "FORBIDDEN", "Organizer role is required");
        }

        const user = await deps.prisma.user.findUnique({
          where: { id: params.id },
          select: {
            id: true,
            role: true,
            _count: { select: { orders: true, tickets: true } },
          },
        });
        if (!user) {
          return fail(set, 404, "USER_NOT_FOUND", "User was not found");
        }
        if (user.role !== "HOST" && user.role !== "STAFF") {
          return fail(set, 403, "FORBIDDEN", "Only HOST or STAFF accounts can be removed");
        }
        if (user._count.orders > 0 || user._count.tickets > 0) {
          return fail(
            set,
            409,
            "USER_HAS_ACTIVITY",
            "Account has orders or tickets and cannot be deleted"
          );
        }

        try {
          const result = await deps.eventClient.clearUserAssignments(user.id);
          if (result.status < 200 || result.status >= 300) {
            return fail(
              set,
              503,
              "USER_ASSIGNMENTS_UNAVAILABLE",
              "Event assignments could not be cleared"
            );
          }
        } catch (error) {
          if (error instanceof InfraError) {
            return fail(
              set,
              503,
              "USER_ASSIGNMENTS_UNAVAILABLE",
              "Event assignments could not be cleared"
            );
          }
          throw error;
        }

        try {
          await deps.prisma.user.delete({ where: { id: user.id } });
        } catch (error) {
          if ((error as { code?: string } | null)?.code === "P2003") {
            return fail(
              set,
              409,
              "USER_HAS_ACTIVITY",
              "Account has orders or tickets and cannot be deleted"
            );
          }
          throw error;
        }
        set.status = 204;
        return null;
      },
      { params: idParams }
    );
}
