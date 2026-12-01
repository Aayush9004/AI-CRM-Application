import { Task } from "../models/Task.js";
import { Lead } from "../models/Lead.js";
import { Contact } from "../models/Contact.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const VALID_STATUSES = ["Pending", "In Progress", "Completed"];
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

export const createTask = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    status,
    priority,
    dueDate,
    relatedLead,
    lead,
    relatedContact,
    contact,
  } = req.body;

  const leadId = relatedLead || lead;
  const contactId = relatedContact || contact;

  if (leadId) {
    const leadDoc = await Lead.findOne({ _id: leadId, owner: req.user._id });
    if (!leadDoc) {
      throw ApiError.badRequest("Referenced lead does not exist or belong to you");
    }
  }

  if (contactId) {
    const contactDoc = await Contact.findOne({ _id: contactId, owner: req.user._id });
    if (!contactDoc) {
      throw ApiError.badRequest("Referenced contact does not exist or belong to you");
    }
  }

  const finalStatus = normalizeStatus(status) || "Pending";
  const finalPriority = normalizePriority(priority) || "Medium";
  const completedAt = finalStatus === "Completed" ? new Date() : null;

  const task = await Task.create({
    owner: req.user._id,
    title: title.trim(),
    description: description ? description.trim() : "",
    status: finalStatus,
    priority: finalPriority,
    dueDate: dueDate || null,
    completedAt,
    relatedLead: leadId || null,
    lead: leadId || null,
    relatedContact: contactId || null,
    contact: contactId || null,
  });

  const populatedTask = await Task.findById(task._id)
    .populate("relatedLead", "name company")
    .populate("relatedContact", "name company");

  res.status(201).json({
    success: true,
    message: "Task created successfully",
    task: populatedTask,
  });
});

export const getTasks = asyncHandler(async (req, res) => {
  const { status, priority, search, sortBy = "dueDate", sortDir = "asc" } = req.query;

  const filter = { owner: req.user._id };

  if (status && status !== "all") {
    filter.status = normalizeStatus(status);
  }
  if (priority) {
    filter.priority = normalizePriority(priority);
  }

  if (search && search.trim()) {
    const term = search.trim();
    filter.$or = [
      { title: { $regex: term, $options: "i" } },
      { description: { $regex: term, $options: "i" } },
    ];
  }

  const sort = { [sortBy]: sortDir === "desc" ? -1 : 1 };

  const tasks = await Task.find(filter)
    .sort(sort)
    .populate("relatedLead", "name company")
    .populate("relatedContact", "name company");

  res.status(200).json({
    success: true,
    count: tasks.length,
    tasks,
  });
});

export const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findOne({
    _id: req.params.id,
    owner: req.user._id,
  })
    .populate("relatedLead", "name company")
    .populate("relatedContact", "name company");

  if (!task) {
    throw ApiError.notFound("Task not found");
  }

  res.status(200).json({
    success: true,
    task,
  });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!task) {
    throw ApiError.notFound("Task not found");
  }

  const {
    title,
    description,
    status,
    priority,
    dueDate,
    relatedLead,
    lead,
    relatedContact,
    contact,
  } = req.body;

  const leadId = relatedLead !== undefined ? relatedLead : lead;
  const contactId = relatedContact !== undefined ? relatedContact : contact;

  if (leadId !== undefined) {
    if (leadId) {
      const leadDoc = await Lead.findOne({ _id: leadId, owner: req.user._id });
      if (!leadDoc) {
        throw ApiError.badRequest("Referenced lead does not exist or belong to you");
      }
      task.relatedLead = leadId;
      task.lead = leadId;
    } else {
      task.relatedLead = null;
      task.lead = null;
    }
  }

  if (contactId !== undefined) {
    if (contactId) {
      const contactDoc = await Contact.findOne({ _id: contactId, owner: req.user._id });
      if (!contactDoc) {
        throw ApiError.badRequest("Referenced contact does not exist or belong to you");
      }
      task.relatedContact = contactId;
      task.contact = contactId;
    } else {
      task.relatedContact = null;
      task.contact = null;
    }
  }

  if (title !== undefined) task.title = title.trim();
  if (description !== undefined) task.description = description.trim();
  if (priority !== undefined) task.priority = normalizePriority(priority);
  if (dueDate !== undefined) task.dueDate = dueDate || null;

  // Task completion timestamp business logic
  if (status !== undefined) {
    const newStatus = normalizeStatus(status);
    const oldStatus = task.status;

    if (newStatus !== oldStatus) {
      if (newStatus === "Completed") {
        task.completedAt = new Date();
      } else {
        task.completedAt = null;
      }
      task.status = newStatus;
    }
    // If newStatus is same as oldStatus and is "Completed", keep task.completedAt as-is!
  }

  await task.save();

  const populatedTask = await Task.findById(task._id)
    .populate("relatedLead", "name company")
    .populate("relatedContact", "name company");

  res.status(200).json({
    success: true,
    message: "Task updated successfully",
    task: populatedTask,
  });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!task) {
    throw ApiError.notFound("Task not found");
  }

  res.status(200).json({
    success: true,
    message: "Task deleted successfully",
  });
});
