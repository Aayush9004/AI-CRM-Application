import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { User } from "../src/models/User.js";

describe("Authentication API", () => {
  it("should register a new user successfully and return token + user", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "Password123",
        company: "Test Co",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe("test@example.com");
    expect(res.body.user.role).toBe("user");
    expect(res.body.user.password).toBeUndefined();

    // Verify password is encrypted in database
    const dbUser = await User.findOne({ email: "test@example.com" }).select("+password");
    expect(dbUser.password).not.toBe("Password123");
    expect(await dbUser.matchPassword("Password123")).toBe(true);
  });

  it("should reject registration if email is already registered", async () => {
    await request(app).post("/api/v1/auth/register").send({
      name: "Existing User",
      email: "duplicate@example.com",
      password: "Password123",
    });

    const res = await request(app).post("/api/v1/auth/register").send({
      name: "Another User",
      email: "duplicate@example.com",
      password: "Password123",
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it("should reject registration attempting to inject admin role", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      name: "Hacker",
      email: "hacker@example.com",
      password: "Password123",
      role: "admin",
    });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("user");
  });

  it("should log in successfully with valid credentials", async () => {
    await request(app).post("/api/v1/auth/register").send({
      name: "Login User",
      email: "login@example.com",
      password: "Password123",
    });

    const res = await request(app).post("/api/v1/auth/login").send({
      email: "login@example.com",
      password: "Password123",
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe("login@example.com");
  });

  it("should reject login with wrong password", async () => {
    await request(app).post("/api/v1/auth/register").send({
      name: "Login User",
      email: "login2@example.com",
      password: "Password123",
    });

    const res = await request(app).post("/api/v1/auth/login").send({
      email: "login2@example.com",
      password: "WrongPassword",
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("should reject access to protected routes without a token", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("should reject access to protected routes with an invalid token", async () => {
    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", "Bearer invalid-garbage-token");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("should allow getting current profile with valid token", async () => {
    const registerRes = await request(app).post("/api/v1/auth/register").send({
      name: "Profile User",
      email: "profile@example.com",
      password: "Password123",
    });

    const token = registerRes.body.token;

    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe("profile@example.com");
  });

  it("should update profile and change password properly", async () => {
    const reg = await request(app).post("/api/v1/auth/register").send({
      name: "Old Name",
      email: "update@example.com",
      password: "Password123",
    });
    const token = reg.body.token;

    const updateRes = await request(app)
      .put("/api/v1/auth/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "New Name",
        company: "New Company",
        password: "NewPassword456",
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.user.name).toBe("New Name");
    expect(updateRes.body.user.company).toBe("New Company");

    // Test logging in with new password
    const loginRes = await request(app).post("/api/v1/auth/login").send({
      email: "update@example.com",
      password: "NewPassword456",
    });
    expect(loginRes.status).toBe(200);
  });
});
