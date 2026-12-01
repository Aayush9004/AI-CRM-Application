import dotenv from "dotenv";
dotenv.config();

import { connectDB, disconnectDB } from "./src/config/db.js";
import { User } from "./src/models/User.js";
import { Lead } from "./src/models/Lead.js";
import { Contact } from "./src/models/Contact.js";
import { Note } from "./src/models/Note.js";
import { Task } from "./src/models/Task.js";

const seedData = async () => {
  try {
    console.log("[Seed] Connecting to MongoDB...");
    await connectDB();

    console.log("[Seed] Preparing demo user...");
    const demoEmail = "alex@timetoprogram.com";

    // Clean existing records for this demo user to avoid duplicates
    let user = await User.findOne({ email: demoEmail });
    if (user) {
      console.log("[Seed] Cleaning existing data for demo user...");
      await Lead.deleteMany({ owner: user._id });
      await Contact.deleteMany({ owner: user._id });
      await Note.deleteMany({ owner: user._id });
      await Task.deleteMany({ owner: user._id });
    } else {
      user = await User.create({
        name: "Alex Carter",
        email: demoEmail,
        password: "Test@1234",
        company: "Time To Program",
        role: "owner",
        avatar: "",
      });
      console.log(`[Seed] Created demo user: ${demoEmail}`);
    }

    const userId = user._id;

    // Seed Contacts
    console.log("[Seed] Seeding Contacts...");
    const contactData = [
      { name: "Olivia Bennett", title: "VP of Sales", company: "Acme Corp", tags: ["decision-maker", "warm"], favorite: true, phone: "+1 555 0101", email: "olivia@acmecorp.com" },
      { name: "Noah Carter", title: "CTO", company: "Globex", tags: ["technical", "champion"], favorite: true, phone: "+1 555 0102", email: "noah@globex.com" },
      { name: "Emma Walsh", title: "Procurement Manager", company: "Initech", tags: ["finance"], favorite: false, phone: "+1 555 0103", email: "emma@initech.com" },
      { name: "Liam Foster", title: "Founder", company: "Umbrella Co", tags: ["executive"], favorite: false, phone: "+1 555 0104", email: "liam@umbrellaco.com" },
      { name: "Ava Mitchell", title: "Head of Operations", company: "Hooli", tags: ["warm"], favorite: false, phone: "+1 555 0105", email: "ava@hooli.com" },
      { name: "Ethan Brooks", title: "Product Lead", company: "Pied Piper", tags: ["champion", "technical"], favorite: true, phone: "+1 555 0106", email: "ethan@piedpiper.com" },
    ];

    const createdContacts = await Contact.insertMany(
      contactData.map((c) => ({ ...c, owner: userId }))
    );
    console.log(`[Seed] Created ${createdContacts.length} contacts.`);

    // Seed Leads
    console.log("[Seed] Seeding Leads...");
    const leadData = [
      { name: "Dribbble Design", company: "Acme Corp", status: "New", priority: "High", source: "Website", value: 89345, order: 0, notes: "High priority lead from direct web inbound.", tags: ["saas"] },
      { name: "Google Pay", company: "Globex", status: "Qualified", priority: "High", source: "Referral", value: 124000, order: 0, notes: "Champion identified, budget confirmed.", tags: ["enterprise"] },
      { name: "Amazon Shopping", company: "Initech", status: "Proposal", priority: "Medium", source: "Cold Outreach", value: 32123, order: 0, notes: "Proposal submitted; waiting on procurement.", tags: ["retail"] },
      { name: "Stripe", company: "Umbrella Co", status: "Won", priority: "High", source: "Event", value: 76500, order: 0, notes: "Closed — annual contract signed.", tags: ["fintech"] },
      { name: "Notion", company: "Soylent", status: "New", priority: "Low", source: "Social", value: 12400, order: 1, notes: "Early exploratory conversation.", tags: ["smb"] },
      { name: "Figma", company: "Hooli", status: "Qualified", priority: "Medium", source: "Website", value: 54000, order: 1, notes: "Product demo completed; positive feedback.", tags: ["design"] },
      { name: "Linear", company: "Pied Piper", status: "Proposal", priority: "High", source: "Referral", value: 98000, order: 1, notes: "Technical evaluation passed.", tags: ["devtool"] },
      { name: "Slack", company: "Vehement", status: "Lost", priority: "Low", source: "Cold Outreach", value: 21000, order: 0, notes: "Went with internal solution.", tags: ["lost"] },
      { name: "Vercel", company: "Massive Dynamic", status: "Won", priority: "High", source: "Referral", value: 143000, order: 1, notes: "Expansion signed; multi-year.", tags: ["infrastructure"] },
    ];

    const createdLeads = await Lead.insertMany(
      leadData.map((l, i) => ({
        ...l,
        dealValue: l.value,
        owner: userId,
        contact: createdContacts[i % createdContacts.length]._id,
        createdAt: new Date(Date.now() - (i + 1) * 7 * 86400000),
      }))
    );
    console.log(`[Seed] Created ${createdLeads.length} leads.`);

    // Seed Notes
    console.log("[Seed] Seeding Notes...");
    const noteData = [
      {
        content: "Decision expected end of month. Loop in a solutions engineer for the technical review.",
        pinned: true,
        lead: createdLeads[1]._id,
      },
      {
        content: "Pricing pushback on the Pro tier — prepare an ROI one-pager before the next call.",
        pinned: false,
        lead: createdLeads[2]._id,
      },
      {
        content: "Champion is highly engaged; identify a backup executive stakeholder ASAP.",
        pinned: true,
        lead: createdLeads[6]._id,
      },
      {
        content: "Great discovery call — strong interest in analytics and AI features.",
        pinned: false,
        lead: createdLeads[0]._id,
      },
    ];

    await Note.insertMany(noteData.map((n) => ({ ...n, owner: userId })));
    console.log("[Seed] Created notes.");

    // Seed Tasks
    console.log("[Seed] Seeding Tasks...");
    const taskData = [
      {
        title: "Send proposal follow-up to Initech",
        priority: "High",
        status: "Pending",
        dueDate: new Date(Date.now() + 2 * 86400000),
        relatedLead: createdLeads[2]._id,
      },
      {
        title: "Schedule technical deep-dive with Globex",
        priority: "Medium",
        status: "In Progress",
        dueDate: new Date(Date.now() + 4 * 86400000),
        relatedLead: createdLeads[1]._id,
      },
      {
        title: "Quarterly check-in with Massive Dynamic",
        priority: "Low",
        status: "Pending",
        dueDate: new Date(Date.now() + 10 * 86400000),
        relatedLead: createdLeads[8]._id,
      },
      {
        title: "Draft ROI one-pager for Initech",
        priority: "High",
        status: "Completed",
        completedAt: new Date(Date.now() - 3 * 86400000),
        dueDate: new Date(Date.now() - 3 * 86400000),
        relatedLead: createdLeads[2]._id,
      },
    ];

    await Task.insertMany(
      taskData.map((t) => ({ ...t, owner: userId, lead: t.relatedLead }))
    );
    console.log("[Seed] Created tasks.");

    console.log("\n✅ Database seeded successfully!");
    console.log(`Demo Account credentials:`);
    console.log(`Email:    ${demoEmail}`);
    console.log(`Password: Test@1234`);

    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error("[Seed error]:", error);
    process.exit(1);
  }
};

seedData();
