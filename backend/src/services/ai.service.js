import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

let client = null;

const getClient = () => {
  if (!env.geminiApiKey) {
    throw ApiError.badRequest(
      "Gemini API key is not configured. Please set GEMINI_API_KEY in the backend environment."
    );
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return client;
};

/**
 * Reusable structured JSON generator using Google Gen AI SDK
 */
export const generateJSON = async ({ prompt, systemInstruction }) => {
  const ai = getClient();
  const modelName = env.geminiModel || "gemini-2.5-flash";

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        systemInstruction: systemInstruction || "You are a professional CRM assistant. Return only valid JSON conforming strictly to the requested structure.",
        responseMimeType: "application/json",
        temperature: 0.3,
      },
    });

    const text = response?.text;
    if (!text) {
      throw new Error("No text response received from Gemini model");
    }

    try {
      const parsed = JSON.parse(text);
      return parsed;
    } catch {
      // Clean possible fences if any remain
      const cleaned = text.replace(/```(?:json)?/g, "").replace(/```/g, "").trim();
      return JSON.parse(cleaned);
    }
  } catch (err) {
    console.error("[Gemini AI Error]:", err.message);
    if (err instanceof ApiError) throw err;
    throw ApiError.internal(`AI generation failed: ${err.message}`);
  }
};

/**
 * Generate lead summary and risk analysis
 */
export const analyzeLeadWithAI = async (leadData) => {
  const prompt = `
Analyze the following sales lead opportunity and provide:
1. "summary": A concise executive summary (2-3 sentences) evaluating deal progress, stakeholder engagement, and momentum.
2. "riskScore": An integer between 0 and 100 representing risk of losing the deal (0 = no risk/safe, 100 = extreme risk/likely lost).
3. "suggestedPriority": One of "Low", "Medium", or "High".
4. "nextBestAction": A concrete, practical next step to advance or close this deal.

Lead Information:
- Contact Name: ${leadData.name}
- Company: ${leadData.company || "Not specified"}
- Email: ${leadData.email || "Not specified"}
- Stage: ${leadData.status}
- Current Priority: ${leadData.priority}
- Source: ${leadData.source}
- Deal Value: $${leadData.value || leadData.dealValue || 0}
- Notes: ${leadData.notes || "None provided"}
- Tags: ${(leadData.tags || []).join(", ") || "None"}
- Expected Close Date: ${leadData.expectedCloseDate ? new Date(leadData.expectedCloseDate).toLocaleDateString() : "Not set"}

Return JSON format:
{
  "summary": string,
  "riskScore": number (0-100),
  "suggestedPriority": "Low" | "Medium" | "High",
  "nextBestAction": string
}
`;

  const raw = await generateJSON({
    prompt,
    systemInstruction: "You are a senior sales strategist and pipeline analyst. Provide clear, realistic, data-driven assessments.",
  });

  // Strict validation and sanitization
  const riskScore = Math.min(100, Math.max(0, parseInt(raw.riskScore, 10) || 50));
  const suggestedPriority = ["Low", "Medium", "High"].includes(raw.suggestedPriority)
    ? raw.suggestedPriority
    : "Medium";

  return {
    summary: String(raw.summary || "").trim(),
    riskScore,
    suggestedPriority,
    priority: suggestedPriority.toLowerCase(),
    nextBestAction: String(raw.nextBestAction || raw.nextAction || "").trim(),
    nextAction: String(raw.nextBestAction || raw.nextAction || "").trim(),
  };
};

/**
 * Generate tailored email draft for a lead or contact
 */
export const generateEmailWithAI = async ({ lead, contact, purpose, tone, customContext }) => {
  const recipientName = lead?.name || contact?.name || "there";
  const recipientCompany = lead?.company || contact?.company || "";
  const dealValue = lead ? `$${lead.value || lead.dealValue || 0}` : "N/A";
  const currentStage = lead ? lead.status : "N/A";

  const prompt = `
Draft a sales email to ${recipientName} (${recipientCompany ? `from ${recipientCompany}` : ""}).

Context:
- Purpose: ${purpose || "Follow-up"}
- Tone: ${tone || "Friendly & professional"}
- Deal Stage: ${currentStage}
- Deal Value: ${dealValue}
- Additional Notes: ${lead?.notes || contact?.notes || ""}
${customContext ? `- Specific user instructions: ${customContext}` : ""}

Return JSON format:
{
  "subject": string (compelling, concise subject line),
  "body": string (complete, ready-to-send email body with appropriate greeting and sign-off placeholders)
}
`;

  const raw = await generateJSON({
    prompt,
    systemInstruction: "You are an expert sales copywriter. Write persuasive, genuine, non-spammy business emails.",
  });

  return {
    subject: String(raw.subject || "Follow-up on next steps").trim(),
    body: String(raw.body || "").trim(),
  };
};

/**
 * Generate sales pipeline insights and health score
 */
export const generatePipelineInsightsWithAI = async (metrics) => {
  const prompt = `
Analyze the following aggregate sales pipeline statistics:
- Total Leads: ${metrics.totalLeads}
- Total Pipeline Value: $${metrics.pipelineValue}
- Closed-Won Revenue: $${metrics.revenueWon}
- Win / Conversion Rate: ${metrics.conversionRate}%
- Open Tasks: ${metrics.openTasks}
- Stage Breakdown: ${JSON.stringify(metrics.pipeline)}
- Source Breakdown: ${JSON.stringify(metrics.sources)}

Provide:
1. "healthScore": An overall pipeline health score (integer between 0 and 100).
2. "headline": A punchy one-sentence executive summary of the pipeline state.
3. "insights": An array of 3 concise, data-driven observations.
4. "recommendations": An array of 3 actionable, high-impact recommendations to improve conversions.

Return JSON format:
{
  "healthScore": number,
  "headline": string,
  "insights": [string, string, string],
  "recommendations": [string, string, string]
}
`;

  const raw = await generateJSON({
    prompt,
    systemInstruction: "You are a VP of Sales Operations. Analyze aggregate pipeline performance with rigorous commercial insight.",
  });

  const healthScore = Math.min(100, Math.max(0, parseInt(raw.healthScore, 10) || 70));

  return {
    healthScore,
    headline: String(raw.headline || "Pipeline is active with opportunities for improvement.").trim(),
    insights: Array.isArray(raw.insights) ? raw.insights.map(String) : [],
    recommendations: Array.isArray(raw.recommendations) ? raw.recommendations.map(String) : [],
  };
};

export const getAiStatus = () => {
  const isConfigured = Boolean(env.geminiApiKey);
  return {
    success: true,
    configured: isConfigured,
    model: env.geminiModel || "gemini-2.5-flash",
  };
};
