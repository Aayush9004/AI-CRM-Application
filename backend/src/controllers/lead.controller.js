import { Lead } from "../models/Lead.js";
import { Contact } from "../models/Contact.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Normalize lead status and priority string casing if needed
const VALID_STATUSES = ["New", "Qualified", "Proposal", "Won", "Lost"];
const VALID_PRIORITIES = ["Low", "Medium", "High"];

const normalizeStatus = (status) => {
  if (!status) return undefined;
  const match = VALID_STATUSES.find(
    (s) => s.toLowerCase() === status.toLowerCase()
  );
  return match || status;
};

const normalizePriority = (priority) => {
  if (!priority) return undefined;
  const match = VALID_PRIORITIES.find(
    (p) => p.toLowerCase() === priority.toLowerCase()
  );
  return match || priority;
};

export const createLead = asyncHandler(async (req, res) => {
  const {
    name,
    company,
    email,
    phone,
    status,
    priority,
    source,
    value,
    dealValue,
    expectedCloseDate,
    contact,
    notes,
    tags,
  } = req.body;

  // Validate contact ownership if supplied
  if (contact) {
    const contactDoc = await Contact.findOne({
      _id: contact,
      owner: req.user._id,
    });
    if (!contactDoc) {
      throw ApiError.badRequest("Referenced contact does not exist or belong to you");
    }
  }

  const finalStatus = normalizeStatus(status) || "New";
  const finalPriority = normalizePriority(priority) || "Medium";
  const numValue = Number(value !== undefined ? value : dealValue) || 0;

  // Find max order in this status column
  const highestOrderLead = await Lead.findOne({
    owner: req.user._id,
    status: finalStatus,
  })
    .sort({ order: -1 })
    .select("order");

  const order = highestOrderLead ? highestOrderLead.order + 1 : 0;

  const lead = await Lead.create({
    owner: req.user._id,
    name: name.trim(),
    company: company ? company.trim() : "",
    email: email ? email.trim() : "",
    phone: phone ? phone.trim() : "",
    status: finalStatus,
    priority: finalPriority,
    source: source || "Website",
    value: numValue,
    dealValue: numValue,
    expectedCloseDate: expectedCloseDate || null,
    contact: contact || null,
    notes: notes || "",
    tags: Array.isArray(tags) ? tags : [],
    order,
  });

  res.status(201).json({
    success: true,
    message: "Lead created successfully",
    lead,
  });
});

export const getLeads = asyncHandler(async (req, res) => {
  const {
    search,
    status,
    priority,
    source,
    startDate,
    endDate,
    page,
    limit,
    sortBy = "createdAt",
    sortDir = "desc",
  } = req.query;

  const filter = { owner: req.user._id };

  if (status) {
    const s = normalizeStatus(status);
    filter.status = s;
  }
  if (priority) {
    const p = normalizePriority(priority);
    filter.priority = p;
  }
  if (source) {
    filter.source = source;
  }

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) filter.createdAt.$lte = new Date(endDate);
  }

  if (search && search.trim()) {
    const term = search.trim();
    filter.$or = [
      { name: { $regex: term, $options: "i" } },
      { company: { $regex: term, $options: "i" } },
      { email: { $regex: term, $options: "i" } },
      { phone: { $regex: term, $options: "i" } },
      { tags: { $in: [new RegExp(term, "i")] } },
    ];
  }

  const sortDirection = sortDir === "asc" ? 1 : -1;
  const sort = { [sortBy]: sortDirection };

  // If pagination is requested via query params
  if (page && limit) {
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const [total, leads] = await Promise.all([
      Lead.countDocuments(filter),
      Lead.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .populate("contact", "name company email phone"),
    ]);

    return res.status(200).json({
      success: true,
      count: leads.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      leads,
    });
  }

  // Non-paginated default expected by frontend
  const leads = await Lead.find(filter)
    .sort(sort)
    .populate("contact", "name company email phone");

  res.status(200).json({
    success: true,
    count: leads.length,
    leads,
  });
});

export const getLeadById = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({
    _id: req.params.id,
    owner: req.user._id,
  }).populate("contact", "name company email phone");

  if (!lead) {
    throw ApiError.notFound("Lead not found");
  }

  res.status(200).json({
    success: true,
    lead,
  });
});

export const updateLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!lead) {
    throw ApiError.notFound("Lead not found");
  }

  const {
    name,
    company,
    email,
    phone,
    status,
    priority,
    source,
    value,
    dealValue,
    expectedCloseDate,
    contact,
    notes,
    tags,
    order,
  } = req.body;

  if (contact !== undefined) {
    if (contact) {
      const contactDoc = await Contact.findOne({
        _id: contact,
        owner: req.user._id,
      });
      if (!contactDoc) {
        throw ApiError.badRequest("Referenced contact does not exist or belong to you");
      }
      lead.contact = contact;
    } else {
      lead.contact = null;
    }
  }

  if (name !== undefined) lead.name = name.trim();
  if (company !== undefined) lead.company = company.trim();
  if (email !== undefined) lead.email = email.trim();
  if (phone !== undefined) lead.phone = phone.trim();
  if (status !== undefined) lead.status = normalizeStatus(status);
  if (priority !== undefined) lead.priority = normalizePriority(priority);
  if (source !== undefined) lead.source = source;
  if (value !== undefined || dealValue !== undefined) {
    const val = Number(value !== undefined ? value : dealValue) || 0;
    lead.value = val;
    lead.dealValue = val;
  }
  if (expectedCloseDate !== undefined) lead.expectedCloseDate = expectedCloseDate;
  if (notes !== undefined) lead.notes = notes;
  if (tags !== undefined) lead.tags = Array.isArray(tags) ? tags : [];
  if (order !== undefined) lead.order = Number(order) || 0;

  await lead.save();

  res.status(200).json({
    success: true,
    message: "Lead updated successfully",
    lead,
  });
});

export const deleteLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!lead) {
    throw ApiError.notFound("Lead not found");
  }

  res.status(200).json({
    success: true,
    message: "Lead deleted successfully",
  });
});

export const reorderLeads = asyncHandler(async (req, res) => {
  const { updates, movedLeadId, destinationStatus, newOrder } = req.body;

  // Support both bulk updates [{ id, status, order }, ...] and single move
  let itemsToUpdate = [];

  if (Array.isArray(updates) && updates.length > 0) {
    itemsToUpdate = updates;
  } else if (movedLeadId && destinationStatus !== undefined) {
    itemsToUpdate = [{ id: movedLeadId, status: destinationStatus, order: newOrder ?? 0 }];
  } else {
    throw ApiError.badRequest(
      "Reorder requires either an 'updates' array or 'movedLeadId' and 'destinationStatus'"
    );
  }

  // Validate status values and IDs
  for (const item of itemsToUpdate) {
    if (!item.id) {
      throw ApiError.badRequest("Each reorder update item must have an id");
    }
    const norm = normalizeStatus(item.status);
    if (!VALID_STATUSES.includes(norm)) {
      throw ApiError.badRequest(`Invalid status: ${item.status}`);
    }
    item.status = norm;
  }

  const ids = itemsToUpdate.map((u) => u.id);

  // Security & multi-tenant isolation:
  // Verify that EVERY affected lead actually belongs to the authenticated user
  const foundCount = await Lead.countDocuments({
    _id: { $in: ids },
    owner: req.user._id,
  });

  if (foundCount !== ids.length) {
    throw ApiError.forbidden("One or more leads do not belong to the current user");
  }

  // Apply updates efficiently with bulkWrite
  const bulkOps = itemsToUpdate.map((item) => ({
    updateOne: {
      filter: { _id: item.id, owner: req.user._id },
      update: {
        $set: {
          status: item.status,
          order: Number(item.order) || 0,
        },
      },
    },
  }));

  await Lead.bulkWrite(bulkOps);

  res.status(200).json({
    success: true,
    message: "Pipeline updated successfully",
  });
});
