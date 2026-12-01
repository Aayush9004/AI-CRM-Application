import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

const createUserAndGetToken = async (email = "taskuser@test.com") => {
  const res = await request(app).post("/api/v1/auth/register").send({
    name: "Task Tester",
    email,
    password: "Password123",
  });
  return res.body.token;
};

describe("Tasks API & Lifecycle Business Logic", () => {
  it("should create a pending task with completedAt null", async () => {
    const token = await createUserAndGetToken("t1@test.com");

    const res = await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Initial Task",
        status: "Pending",
      });

    expect(res.status).toBe(201);
    expect(res.body.task.completedAt).toBeNull();
  });

  it("should create a task with completed status having completedAt timestamp", async () => {
    const token = await createUserAndGetToken("t2@test.com");

    const res = await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Immediate Done",
        status: "Completed",
      });

    expect(res.status).toBe(201);
    expect(res.body.task.completedAt).toBeDefined();
    expect(new Date(res.body.task.completedAt).getTime()).not.toBeNaN();
  });

  it("should set completedAt when transitioning from Pending to Completed", async () => {
    const token = await createUserAndGetToken("t3@test.com");

    const createRes = await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "In Progress Task", status: "In Progress" });

    const taskId = createRes.body.task._id;
    expect(createRes.body.task.completedAt).toBeNull();

    // Transition to Completed
    const updateRes = await request(app)
      .put(`/api/v1/tasks/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "Completed" });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.task.status).toBe("Completed");
    expect(updateRes.body.task.completedAt).toBeDefined();
    expect(new Date(updateRes.body.task.completedAt).getTime()).not.toBeNaN();
  });

  it("should reset completedAt to null when reopening a Completed task", async () => {
    const token = await createUserAndGetToken("t4@test.com");

    const createRes = await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Done Task", status: "Completed" });

    const taskId = createRes.body.task._id;
    expect(createRes.body.task.completedAt).toBeDefined();

    // Reopen task
    const reopenRes = await request(app)
      .put(`/api/v1/tasks/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "In Progress" });

    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.task.status).toBe("In Progress");
    expect(reopenRes.body.task.completedAt).toBeNull();
  });

  it("should NOT overwrite original completedAt when updating unrelated fields on a Completed task", async () => {
    const token = await createUserAndGetToken("t5@test.com");

    const createRes = await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Completed Task", status: "Completed" });

    const taskId = createRes.body.task._id;
    const originalCompletedAt = createRes.body.task.completedAt;

    // Small delay
    await new Promise((r) => setTimeout(r, 50));

    // Update title without changing status
    const updateRes = await request(app)
      .put(`/api/v1/tasks/${taskId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Renamed Completed Task", status: "Completed" });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.task.title).toBe("Renamed Completed Task");
    expect(new Date(updateRes.body.task.completedAt).toISOString()).toBe(
      new Date(originalCompletedAt).toISOString()
    );
  });

  it("should reject referencing a lead belonging to another user", async () => {
    const tokenA = await createUserAndGetToken("userA_tasks@test.com");
    const tokenB = await createUserAndGetToken("userB_tasks@test.com");

    const leadRes = await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "User A Lead" });
    const leadId = leadRes.body.lead._id;

    // User B tries to link User A's lead to a task
    const taskRes = await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        title: "Malicious Task",
        relatedLead: leadId,
      });

    expect(taskRes.status).toBe(400);
  });
});
