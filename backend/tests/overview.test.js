import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

const createUserAndGetToken = async (email = "overview@test.com") => {
  const res = await request(app).post("/api/v1/auth/register").send({
    name: "Overview Tester",
    email,
    password: "Password123",
  });
  return res.body.token;
};

describe("Dashboard Overview & Analytics API", () => {
  it("should handle empty database gracefully without crashing", async () => {
    const token = await createUserAndGetToken("empty@test.com");

    const res = await request(app)
      .get("/api/v1/overview")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.stats.totalLeads).toBe(0);
    expect(res.body.stats.pipelineValue).toBe(0);
    expect(res.body.stats.revenueWon).toBe(0);
    expect(res.body.stats.conversionRate).toBe(0);
    expect(res.body.pipeline).toHaveLength(5);
    expect(res.body.trend).toHaveLength(6);
    expect(res.body.recentLeads).toHaveLength(0);
  });

  it("should aggregate leads, contacts, and tasks accurately for the authenticated user", async () => {
    const tokenA = await createUserAndGetToken("ownerA@test.com");
    const tokenB = await createUserAndGetToken("ownerB@test.com");

    // User A creates leads
    await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "Lead 1", status: "Won", value: 40000 });

    await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "Lead 2", status: "Lost", value: 10000 });

    await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "Lead 3", status: "Proposal", value: 25000 });

    // User A creates contacts and tasks
    await request(app)
      .post("/api/v1/contacts")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "Contact A1" });

    await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "Task A1", status: "Pending" });

    await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "Task A2", status: "Completed" });

    // User B creates data (should not leak into User A's overview)
    await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ name: "User B Won Deal", status: "Won", value: 1000000 });

    // Fetch User A overview
    const resA = await request(app)
      .get("/api/v1/overview")
      .set("Authorization", `Bearer ${tokenA}`);

    expect(resA.status).toBe(200);
    const { stats, pipeline } = resA.body;

    expect(stats.totalLeads).toBe(3);
    expect(stats.pipelineValue).toBe(75000);
    expect(stats.revenueWon).toBe(40000); // Excludes User B's 1000000
    expect(stats.totalContacts).toBe(1);
    expect(stats.totalTasks).toBe(2);
    expect(stats.openTasks).toBe(1);

    // Won = 1, Lost = 1 => Closed = 2 => Conversion = 50%
    expect(stats.conversionRate).toBe(50);

    const wonStage = pipeline.find((s) => s.stage === "Won");
    expect(wonStage.count).toBe(1);
    expect(wonStage.value).toBe(40000);
  });
});
