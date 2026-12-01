import { Lead } from "../models/Lead.js";
import { Contact } from "../models/Contact.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as aiService from "../services/ai.service.js";
import { getDashboardOverview } from "../services/overview.service.js";

export const getStatus = asyncHandler(async (req, res) => {
  const status = aiService.getAiStatus();
  res.status(200).json(status);
});

export const analyzeLead = asyncHandler(async (req, res) => {
  const leadId = req.params.id || req.body.leadId;

  if (!leadId) {
    throw ApiError.badRequest("Lead ID is required");
  }

  const lead = await Lead.findOne({
    _id: leadId,
    owner: req.user._id,
  });

  if (!lead) {
    throw ApiError.notFound("Lead not found or unauthorized");
  }

  const analysis = await aiService.analyzeLeadWithAI(lead);

  // Cache validated analysis in the Lead document
  lead.summary = analysis.summary;
  lead.aiSummary = analysis.summary;
  lead.riskScore = analysis.riskScore;
  lead.aiRiskScore = analysis.riskScore;
  lead.suggestedPriority = analysis.suggestedPriority;
  lead.nextAction = analysis.nextAction;
  lead.nextBestAction = analysis.nextBestAction;

  await lead.save();

  res.status(200).json({
    success: true,
    ...analysis,
  });
});

export const draftEmail = asyncHandler(async (req, res) => {
  const { leadId, contactId, purpose, tone, context } = req.body;

  let lead = null;
  let contact = null;

  if (leadId) {
    lead = await Lead.findOne({ _id: leadId, owner: req.user._id });
    if (!lead) {
      throw ApiError.notFound("Referenced lead not found or unauthorized");
    }
  }

  if (contactId) {
    contact = await Contact.findOne({ _id: contactId, owner: req.user._id });
    if (!contact) {
      throw ApiError.notFound("Referenced contact not found or unauthorized");
    }
  }

  if (!lead && !contact) {
    throw ApiError.badRequest("Either leadId or contactId is required to generate an email");
  }

  const result = await aiService.generateEmailWithAI({
    lead,
    contact,
    purpose,
    tone,
    customContext: context,
  });

  res.status(200).json({
    success: true,
    ...result,
  });
});

export const getSalesInsights = asyncHandler(async (req, res) => {
  // Compute user pipeline statistics
  const overview = await getDashboardOverview(req.user._id);

  const metrics = {
    totalLeads: overview.stats.totalLeads,
    pipelineValue: overview.stats.pipelineValue,
    revenueWon: overview.stats.revenueWon,
    conversionRate: overview.stats.conversionRate,
    openTasks: overview.stats.openTasks,
    pipeline: overview.pipeline,
    sources: overview.sources,
  };

  const insights = await aiService.generatePipelineInsightsWithAI(metrics);

  res.status(200).json({
    success: true,
    ...insights,
  });
});
