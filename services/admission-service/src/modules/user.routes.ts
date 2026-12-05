import type { Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { Elysia, t } from "elysia";
import type { Deps } from "../deps";
import { createJwtAuth, deriveCurrentUser } from "../lib/auth";
import { fail } from "../lib/http";

const role = t.Optional(t.Union([t.Literal("HOST"), t.Literal("STAFF"), t.Literal("ORGANIZER"), t.Literal("ATTENDEE")]));
const managedRole = t.Union([t.Literal("HOST"), t.Literal("STAFF")]);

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
    );
}
