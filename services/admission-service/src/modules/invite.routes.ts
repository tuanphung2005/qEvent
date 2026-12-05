import { Elysia, t } from "elysia";
import type { Deps } from "../deps";
import { createJwtAuth, deriveCurrentUser } from "../lib/auth";
import { fail } from "../lib/http";
import {
  createInvite,
  listInvites,
  previewInvite,
  redeemInvite,
  revokeInvite,
} from "../services/invite.service";

const codeParams = t.Object({ code: t.String({ minLength: 8, maxLength: 200 }) });

export function inviteRoutes(deps: Deps, secret: string) {
  return new Elysia({ prefix: "/api", tags: ["invites"] })
    .use(createJwtAuth(secret))
    .derive(deriveCurrentUser)
    .post(
      "/invites",
      async ({ body, currentUser, set }) => {
        if (!currentUser) return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        const result = await createInvite(deps, currentUser, body);
        set.status = result.status;
        return result.body;
      },
      {
        body: t.Object({
          eventId: t.String({ minLength: 1 }),
          ticketTypeId: t.String({ minLength: 1 }),
          label: t.Optional(t.String({ maxLength: 120 })),
          maxUses: t.Optional(t.Integer({ minimum: 1, maximum: 1000 })),
          expiresAt: t.Optional(t.String({ minLength: 1 })),
        }),
      }
    )
    .get(
      "/invites",
      async ({ currentUser, query, set }) => {
        if (!currentUser) return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        const result = await listInvites(deps, currentUser, query.eventId);
        set.status = result.status;
        return result.body;
      },
      { query: t.Object({ eventId: t.String({ minLength: 1 }) }) }
    )
    .delete(
      "/invites/:id",
      async ({ currentUser, params, set }) => {
        if (!currentUser) return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        const result = await revokeInvite(deps, currentUser, params.id);
        set.status = result.status;
        return result.body;
      },
      { params: t.Object({ id: t.String({ minLength: 1 }) }) }
    )
    .get(
      "/invites/:code",
      async ({ params, set }) => {
        const result = await previewInvite(deps, params.code);
        set.status = result.status;
        return result.body;
      },
      { params: codeParams }
    )
    .post(
      "/invites/:code/redeem",
      async ({ currentUser, params, set }) => {
        if (!currentUser) return fail(set, 401, "UNAUTHORIZED", "Authentication is required");
        const result = await redeemInvite(deps, currentUser, params.code);
        set.status = result.status;
        if (result.location) set.headers.location = result.location;
        return result.body;
      },
      { params: codeParams }
    );
}
