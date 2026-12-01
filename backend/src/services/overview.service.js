import mongoose from "mongoose";
import { Lead } from "../models/Lead.js";
import { Contact } from "../models/Contact.js";
import { Task } from "../models/Task.js";

const STAGES = ["New", "Qualified", "Proposal", "Won", "Lost"];
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

export const getDashboardOverview = async (userId) => {
  const userObjectId = new mongoose.Types.ObjectId(userId);

  // 1. Pipeline stage aggregation
  const pipelineAgg = await Lead.aggregate([
    { $match: { owner: userObjectId } },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        value: { $sum: { $ifNull: ["$value", { $ifNull: ["$dealValue", 0] }] } },
      },
    },
  ]);

  const byStage = Object.fromEntries(
    STAGES.map((s) => [s, { count: 0, value: 0 }])
  );

  let totalValue = 0;
  let totalLeadCount = 0;

  for (const item of pipelineAgg) {
    if (byStage[item._id]) {
      byStage[item._id] = { count: item.count, value: item.value };
    }
    totalValue += item.value;
    totalLeadCount += item.count;
  }

  const wonValue = byStage.Won?.value || 0;
  const wonCount = byStage.Won?.count || 0;
  const lostCount = byStage.Lost?.count || 0;
  const closedCount = wonCount + lostCount;
  const conversionRate = closedCount > 0 ? Math.round((wonCount / closedCount) * 100) : 0;

  // 2. Lead source aggregation
  const sourcesAgg = await Lead.aggregate([
    { $match: { owner: userObjectId } },
    {
      $group: {
        _id: "$source",
        count: { $sum: 1 },
        value: { $sum: { $ifNull: ["$value", 0] } },
      },
    },
    { $sort: { count: -1 } },
  ]);

  // 3. Contacts count
  const totalContacts = await Contact.countDocuments({ owner: userObjectId });

  // 4. Tasks aggregation
  const now = new Date();
  const tasks = await Task.find({ owner: userObjectId }).select(
    "status dueDate completedAt"
  );

  let totalTasks = tasks.length;
  let openTasks = 0;
  let pendingTasks = 0;
  let inProgressTasks = 0;
  let completedTasks = 0;
  let overdueTasks = 0;
  let upcomingTasks = 0;

  for (const t of tasks) {
    if (t.status === "Completed") {
      completedTasks++;
    } else {
      openTasks++;
      if (t.status === "Pending") pendingTasks++;
      if (t.status === "In Progress") inProgressTasks++;

      if (t.dueDate) {
        const due = new Date(t.dueDate);
        if (due < now) {
          overdueTasks++;
        } else {
          upcomingTasks++;
        }
      }
    }
  }

  // 5. Trend for the last 6 months
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      year: d.getFullYear(),
      monthIdx: d.getMonth(),
      label: MONTH_LABELS[d.getMonth()],
      key: `${d.getFullYear()}-${d.getMonth()}`,
    });
  }

  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const recentLeadsForTrend = await Lead.find({
    owner: userObjectId,
    createdAt: { $gte: sixMonthsAgo },
  }).select("status value dealValue createdAt");

  const trendMap = Object.fromEntries(
    months.map((m) => [m.key, { month: m.label, leads: 0, won: 0 }])
  );

  for (const l of recentLeadsForTrend) {
    const d = new Date(l.createdAt);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (trendMap[key]) {
      trendMap[key].leads += 1;
      if (l.status === "Won") {
        trendMap[key].won += l.value || l.dealValue || 0;
      }
    }
  }

  const trend = months.map((m) => trendMap[m.key]);

  // 6. Recent leads
  const recentLeadsDocs = await Lead.find({ owner: userObjectId })
    .sort({ updatedAt: -1 })
    .limit(6)
    .select("name company status value dealValue updatedAt createdAt");

  const recentLeads = recentLeadsDocs.map((l) => ({
    id: l._id,
    _id: l._id,
    name: l.name,
    company: l.company,
    status: l.status,
    value: l.value || l.dealValue || 0,
    updatedAt: l.updatedAt,
  }));

  const pipeline = STAGES.map((s) => ({
    stage: s,
    count: byStage[s].count,
    value: byStage[s].value,
  }));

  return {
    success: true,
    stats: {
      revenueWon: wonValue,
      pipelineValue: totalValue,
      totalLeads: totalLeadCount,
      totalContacts,
      openTasks,
      conversionRate,
      totalTasks,
      pendingTasks,
      inProgressTasks,
      completedTasks,
      overdueTasks,
      upcomingTasks,
    },
    pipeline,
    trend,
    recentLeads,
    sources: sourcesAgg.map((s) => ({
      source: s._id || "Other",
      count: s.count,
      value: s.value,
    })),
  };
};
