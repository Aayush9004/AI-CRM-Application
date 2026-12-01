import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

const createUserAndGetToken = async (email = "user@test.com") => {
  const res = await request(app).post("/api/v1/auth/register").send({
    name: "Lead Tester",
    email,
    password: "Password123",
  });
  return res.body.token;
};

describe("Leads & Kanban API", () => {
  it("should create a lead successfully with value and status", async () => {
    const token = await createUserAndGetToken("lead1@test.com");

    const res = await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Acme Deal",
        company: "Acme Corp",
        email: "contact@acme.com",
        status: "Qualified",
        priority: "High",
        source: "Website",
        value: 50000,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.lead.name).toBe("Acme Deal");
    expect(res.body.lead.value).toBe(50000);
    expect(res.body.lead.status).toBe("Qualified");
  });

  it("should enforce multi-tenant isolation: user cannot access another user's lead", async () => {
    const tokenA = await createUserAndGetToken("userA@test.com");
    const tokenB = await createUserAndGetToken("userB@test.com");

    // User A creates a lead
    const createRes = await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        name: "User A Secret Lead",
        value: 10000,
      });
    const leadId = createRes.body.lead._id;

    // User B tries to get user A's lead
    const getRes = await request(app)
      .get(`/api/v1/leads/${leadId}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(getRes.status).toBe(404);

    // User B tries to update user A's lead
    const updateRes = await request(app)
      .put(`/api/v1/leads/${leadId}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ name: "Hacked" });
    expect(updateRes.status).toBe(404);

    // User B tries to delete user A's lead
    const deleteRes = await request(app)
      .delete(`/api/v1/leads/${leadId}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(deleteRes.status).toBe(404);
  });

  it("should filter leads by status and search by name", async () => {
    const token = await createUserAndGetToken("filter@test.com");

    await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Alpha Software", status: "New", value: 1000 });

    await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Beta Analytics", status: "Won", value: 5000 });

    // Filter by status = Won
    const wonRes = await request(app)
      .get("/api/v1/leads?status=Won")
      .set("Authorization", `Bearer ${token}`);
    expect(wonRes.body.count).toBe(1);
    expect(wonRes.body.leads[0].name).toBe("Beta Analytics");

    // Search by name
    const searchRes = await request(app)
      .get("/api/v1/leads?search=Alpha")
      .set("Authorization", `Bearer ${token}`);
    expect(searchRes.body.count).toBe(1);
    expect(searchRes.body.leads[0].name).toBe("Alpha Software");
  });

  it("should reorder leads for Kanban and reject cross-user reorder updates", async () => {
    const tokenA = await createUserAndGetToken("reorderA@test.com");
    const tokenB = await createUserAndGetToken("reorderB@test.com");

    const l1 = await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "Lead 1", status: "New", order: 0 });

    const l2 = await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "Lead 2", status: "New", order: 1 });

    const lB = await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ name: "Lead B", status: "New", order: 0 });

    // User A successfully reorders their own leads
    const reorderRes = await request(app)
      .patch("/api/v1/leads/reorder")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        updates: [
          { id: l1.body.lead._id, status: "Qualified", order: 0 },
          { id: l2.body.lead._id, status: "Qualified", order: 1 },
        ],
      });
    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.success).toBe(true);

    // Verify lead 1 status was updated to Qualified
    const checkL1 = await request(app)
      .get(`/api/v1/leads/${l1.body.lead._id}`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(checkL1.body.lead.status).toBe("Qualified");

    // Cross-user reorder attack: user A tries to reorder user B's lead
    const attackRes = await request(app)
      .patch("/api/v1/leads/reorder")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        updates: [
          { id: lB.body.lead._id, status: "Won", order: 99 },
        ],
      });
    expect(attackRes.status).toBe(403);
  });
});
