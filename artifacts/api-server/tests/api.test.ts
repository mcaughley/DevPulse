import { beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import type { Express } from "express";

// Ensure the GitHub connector lookup resolves to "no token" so that
// /api/search/code deterministically reports authRequired: true.
delete process.env.REPLIT_CONNECTORS_HOSTNAME;
delete process.env.REPL_IDENTITY;
delete process.env.WEB_REPL_RENEWAL;

let app: Express;

beforeAll(async () => {
  // Import after env manipulation so githubAuth sees the cleaned env.
  app = (await import("../src/app")).default;
});

describe("GET /api/search", () => {
  it("returns 400 when q is missing", async () => {
    const res = await request(app).get("/api/search");
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/q is required/i);
  });

  it("returns 400 when q is blank", async () => {
    const res = await request(app).get("/api/search").query({ q: "   " });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });
});

describe("GET /api/search/code", () => {
  it("returns 400 when q is missing", async () => {
    const res = await request(app).get("/api/search/code");
    expect(res.status).toBe(400);
  });

  it("reports authRequired: true without a GitHub token", async () => {
    const res = await request(app)
      .get("/api/search/code")
      .query({ q: "useState" });
    expect(res.status).toBe(200);
    expect(res.body.authRequired).toBe(true);
    expect(res.body.items).toEqual([]);
    expect(res.body.totalCount).toBe(0);
  });
});

describe("GET /api/healthz", () => {
  it("responds ok", async () => {
    const res = await request(app).get("/api/healthz");
    expect(res.status).toBe(200);
  });
});
