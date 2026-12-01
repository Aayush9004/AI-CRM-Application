import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import * as aiService from "../src/services/ai.service.js";
import { Lead } from "../src/models/Lead.js";

const createUserAndGetToken = async (email = "aitest@test.com") => {
  const res = await request(app).post("/api/v1/auth/register").send({
    name: "AI Tester",
    email,
    password: "Password123",
  });
  return res.body.token;
};

describe("Gemini AI API & Structured Outputs", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("should return AI configuration status", async () => {
    const res = await request(app).get("/api/v1/ai/status");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.configured).toBe(true);
    expect(res.body.model).toBeDefined();
  });

  it("should generate AI lead summary, validate structured output, and cache on Lead", async () => {
    const token = await createUserAndGetToken("leadai@test.com");

    const leadRes = await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Enterprise Cloud Deal",
        company: "Cloud Corp",
        status: "Proposal",
        value: 120000,
      });
    const leadId = leadRes.body.lead._id;

    // Mock AI service generateJSON response
    vi.spyOn(aiService, "analyzeLeadWithAI").mockResolvedValue({
      summary: "High potential deal with budget confirmed. Procurement review pending.",
      riskScore: 28,
      suggestedPriority: "High",
      priority: "high",
      nextBestAction: "Deliver customer references to legal team.",
      nextAction: "Deliver customer references to legal team.",
    });

    const aiRes = await request(app)
      .post("/api/v1/ai/lead-summary")
      .set("Authorization", `Bearer ${token}`)
      .send({ leadId });

    expect(aiRes.status).toBe(200);
    expect(aiRes.body.success).toBe(true);
    expect(aiRes.body.summary).toBe("High potential deal with budget confirmed. Procurement review pending.");
    expect(aiRes.body.riskScore).toBe(28);
    expect(aiRes.body.suggestedPriority).toBe("High");
    expect(aiRes.body.nextBestAction).toBe("Deliver customer references to legal team.");

    // Verify cache saved into database
    const dbLead = await Lead.findById(leadId);
    expect(dbLead.summary).toBe("High potential deal with budget confirmed. Procurement review pending.");
    expect(dbLead.riskScore).toBe(28);
    expect(dbLead.nextBestAction).toBe("Deliver customer references to legal team.");
  });

  it("should generate structured email draft", async () => {
    const token = await createUserAndGetToken("emailai@test.com");

    const leadRes = await request(app)
      .post("/api/v1/leads")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Alex Jones", company: "Jones LLC" });
    const leadId = leadRes.body.lead._id;

    vi.spyOn(aiService, "generateEmailWithAI").mockResolvedValue({
      subject: "Quick follow-up on our recent proposal",
      body: "Hi Alex,\n\nFollowing up on our discussion regarding the roadmap...",
    });

    const res = await request(app)
      .post("/api/v1/ai/generate-email")
      .set("Authorization", `Bearer ${token}`)
      .send({
        leadId,
        purpose: "Follow-up",
        tone: "Friendly & professional",
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.subject).toContain("follow-up");
    expect(res.body.body).toContain("Following up");
  });

  it("should generate sales pipeline insights", async () => {
    const token = await createUserAndGetToken("insightsai@test.com");

    vi.spyOn(aiService, "generatePipelineInsightsWithAI").mockResolvedValue({
      healthScore: 82,
      headline: "Pipeline is healthy with strong proposal momentum.",
      insights: ["Observation 1", "Observation 2"],
      recommendations: ["Action 1", "Action 2"],
    });

    const res = await request(app)
      .post("/api/v1/ai/sales-insights")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.healthScore).toBe(82);
    expect(res.body.insights).toHaveLength(2);
    expect(res.body.recommendations).toHaveLength(2);
  });
});
