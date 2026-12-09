import { http, HttpResponse } from "msw";
import { host } from "../../../test/msw/fixtures";

export const handlers = [
  http.get("/api/users/:userId/assignments", ({ params }) =>
    HttpResponse.json({
      assignments:
        params.userId === host.id
          ? [
              {
                eventId: "7c1e9a3d-0000-4000-8000-000000000001",
                eventName: "Tech Summit Vietnam 2026",
                role: "HOST",
              },
            ]
          : [],
    }),
  ),
  http.delete("/api/users/:userId", () => new HttpResponse(null, { status: 204 })),
];
