import { User } from "../models/User.js";
import { Lead } from "../models/Lead.js";
import { Contact } from "../models/Contact.js";
import { Note } from "../models/Note.js";
import { Task } from "../models/Task.js";

export const autoSeedDemo = async () => {
  try {
    const existing = await User.findOne({ email: "alex@timetoprogram.com" });
    if (existing) return;

    const user = await User.create({
      name: "Alex Carter",
      email: "alex@timetoprogram.com",
      password: "Test@1234",
      company: "Time To Program",
      role: "owner",
      avatar: "",
    });

    const userId = user._id;

    const contacts = await Contact.insertMany([
      { name: "Olivia Bennett", title: "VP of Sales", company: "Acme Corp", tags: ["decision-maker", "warm"], favorite: true, phone: "+1 555 0101", email: "olivia@acmecorp.com", owner: userId },
      { name: "Noah Carter", title: "CTO", company: "Globex", tags: ["technical", "champion"], favorite: true, phone: "+1 555 0102", email: "noah@globex.com", owner: userId },
      { name: "Emma Walsh", title: "Procurement Manager", company: "Initech", tags: ["finance"], favorite: false, phone: "+1 555 0103", email: "emma@initech.com", owner: userId },
      { name: "Liam Foster", title: "Founder", company: "Umbrella Co", tags: ["executive"], favorite: false, phone: "+1 555 0104", email: "liam@umbrellaco.com", owner: userId },
    ]);

    const leads = await Lead.insertMany([
      { name: "Dribbble Design", company: "Acme Corp", status: "New", priority: "High", source: "Website", value: 89345, dealValue: 89345, order: 0, notes: "High priority lead from direct web inbound.", tags: ["saas"], owner: userId, contact: contacts[0]._id },
      { name: "Google Pay", company: "Globex", status: "Qualified", priority: "High", source: "Referral", value: 124000, dealValue: 124000, order: 0, notes: "Champion identified, budget confirmed.", tags: ["enterprise"], owner: userId, contact: contacts[1]._id },
      { name: "Amazon Shopping", company: "Initech", status: "Proposal", priority: "Medium", source: "Cold Outreach", value: 32123, dealValue: 32123, order: 0, notes: "Proposal submitted; waiting on procurement.", tags: ["retail"], owner: userId, contact: contacts[2]._id },
      { name: "Stripe", company: "Umbrella Co", status: "Won", priority: "High", source: "Event", value: 76500, dealValue: 76500, order: 0, notes: "Closed — annual contract signed.", tags: ["fintech"], owner: userId, contact: contacts[3]._id },
      { name: "Linear", company: "Pied Piper", status: "Proposal", priority: "High", source: "Referral", value: 98000, dealValue: 98000, order: 1, notes: "Technical evaluation passed.", tags: ["devtool"], owner: userId },
      { name: "Vercel", company: "Massive Dynamic", status: "Won", priority: "High", source: "Referral", value: 143000, dealValue: 143000, order: 1, notes: "Expansion signed; multi-year.", tags: ["infrastructure"], owner: userId },
    ]);

    await Note.insertMany([
      { content: "Decision expected end of month. Loop in a solutions engineer for the technical review.", pinned: true, lead: leads[1]._id, owner: userId },
      { content: "Pricing pushback on the Pro tier — prepare an ROI one-pager before the next call.", pinned: false, lead: leads[2]._id, owner: userId },
      { content: "Champion is highly engaged; identify a backup executive stakeholder ASAP.", pinned: true, lead: leads[4]._id, owner: userId },
    ]);

    await Task.insertMany([
      { title: "Send proposal follow-up to Initech", priority: "High", status: "Pending", dueDate: new Date(Date.now() + 2 * 86400000), relatedLead: leads[2]._id, owner: userId },
      { title: "Schedule technical deep-dive with Globex", priority: "Medium", status: "In Progress", dueDate: new Date(Date.now() + 4 * 86400000), relatedLead: leads[1]._id, owner: userId },
      { title: "Draft ROI one-pager for Initech", priority: "High", status: "Completed", completedAt: new Date(Date.now() - 3 * 86400000), dueDate: new Date(Date.now() - 3 * 86400000), relatedLead: leads[2]._id, owner: userId },
    ]);

    console.log("[MongoDB] Auto-seeded demo account (alex@timetoprogram.com / Test@1234) successfully.");
  } catch (err) {
    console.error("[Auto-seed Notice]:", err.message);
  }
};
