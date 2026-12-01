import { Note } from "../models/Note.js";
import { Lead } from "../models/Lead.js";
import { Contact } from "../models/Contact.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createNote = asyncHandler(async (req, res) => {
  const { title, content, lead, contact, pinned } = req.body;

  // Validate referenced lead if provided
  if (lead) {
    const leadDoc = await Lead.findOne({ _id: lead, owner: req.user._id });
    if (!leadDoc) {
      throw ApiError.badRequest("Referenced lead does not exist or belong to you");
    }
  }

  // Validate referenced contact if provided
  if (contact) {
    const contactDoc = await Contact.findOne({ _id: contact, owner: req.user._id });
    if (!contactDoc) {
      throw ApiError.badRequest("Referenced contact does not exist or belong to you");
    }
  }

  const note = await Note.create({
    owner: req.user._id,
    title: title || "",
    content: content.trim(),
    lead: lead || null,
    contact: contact || null,
    pinned: Boolean(pinned),
  });

  const populatedNote = await Note.findById(note._id)
    .populate("lead", "name company")
    .populate("contact", "name company");

  res.status(201).json({
    success: true,
    message: "Note created successfully",
    note: populatedNote,
  });
});

export const getNotes = asyncHandler(async (req, res) => {
  const { search, pinned, lead, contact } = req.query;

  const filter = { owner: req.user._id };

  if (pinned !== undefined) {
    filter.pinned = pinned === "true" || pinned === true;
  }
  if (lead) {
    filter.lead = lead;
  }
  if (contact) {
    filter.contact = contact;
  }

  if (search && search.trim()) {
    const term = search.trim();
    filter.$or = [
      { content: { $regex: term, $options: "i" } },
      { title: { $regex: term, $options: "i" } },
    ];
  }

  const notes = await Note.find(filter)
    .sort({ pinned: -1, createdAt: -1 })
    .populate("lead", "name company")
    .populate("contact", "name company");

  res.status(200).json({
    success: true,
    count: notes.length,
    notes,
  });
});

export const getNoteById = asyncHandler(async (req, res) => {
  const note = await Note.findOne({
    _id: req.params.id,
    owner: req.user._id,
  })
    .populate("lead", "name company")
    .populate("contact", "name company");

  if (!note) {
    throw ApiError.notFound("Note not found");
  }

  res.status(200).json({
    success: true,
    note,
  });
});

export const updateNote = asyncHandler(async (req, res) => {
  const note = await Note.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!note) {
    throw ApiError.notFound("Note not found");
  }

  const { title, content, lead, contact, pinned } = req.body;

  if (lead !== undefined) {
    if (lead) {
      const leadDoc = await Lead.findOne({ _id: lead, owner: req.user._id });
      if (!leadDoc) {
        throw ApiError.badRequest("Referenced lead does not exist or belong to you");
      }
      note.lead = lead;
    } else {
      note.lead = null;
    }
  }

  if (contact !== undefined) {
    if (contact) {
      const contactDoc = await Contact.findOne({ _id: contact, owner: req.user._id });
      if (!contactDoc) {
        throw ApiError.badRequest("Referenced contact does not exist or belong to you");
      }
      note.contact = contact;
    } else {
      note.contact = null;
    }
  }

  if (title !== undefined) note.title = title.trim();
  if (content !== undefined) note.content = content.trim();
  if (pinned !== undefined) note.pinned = Boolean(pinned);

  await note.save();

  const populatedNote = await Note.findById(note._id)
    .populate("lead", "name company")
    .populate("contact", "name company");

  res.status(200).json({
    success: true,
    message: "Note updated successfully",
    note: populatedNote,
  });
});

export const deleteNote = asyncHandler(async (req, res) => {
  const note = await Note.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!note) {
    throw ApiError.notFound("Note not found");
  }

  res.status(200).json({
    success: true,
    message: "Note deleted successfully",
  });
});
