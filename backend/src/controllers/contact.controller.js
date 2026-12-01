import { Contact } from "../models/Contact.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createContact = asyncHandler(async (req, res) => {
  const { name, title, jobTitle, company, email, phone, tags, favorite, notes } =
    req.body;

  const contact = await Contact.create({
    owner: req.user._id,
    name: name.trim(),
    title: title || jobTitle || "",
    jobTitle: jobTitle || title || "",
    company: company ? company.trim() : "",
    email: email ? email.trim() : "",
    phone: phone ? phone.trim() : "",
    tags: Array.isArray(tags) ? tags : [],
    favorite: Boolean(favorite),
    notes: notes || "",
  });

  res.status(201).json({
    success: true,
    message: "Contact created successfully",
    contact,
  });
});

export const getContacts = asyncHandler(async (req, res) => {
  const { search, tag, favorite, sortBy = "createdAt", sortDir = "desc" } = req.query;

  const filter = { owner: req.user._id };

  if (favorite !== undefined) {
    filter.favorite = favorite === "true" || favorite === true;
  }

  if (tag) {
    filter.tags = tag;
  }

  if (search && search.trim()) {
    const term = search.trim();
    filter.$or = [
      { name: { $regex: term, $options: "i" } },
      { company: { $regex: term, $options: "i" } },
      { email: { $regex: term, $options: "i" } },
      { phone: { $regex: term, $options: "i" } },
      { title: { $regex: term, $options: "i" } },
      { jobTitle: { $regex: term, $options: "i" } },
    ];
  }

  const sort = { [sortBy]: sortDir === "asc" ? 1 : -1 };

  const contacts = await Contact.find(filter).sort(sort);

  res.status(200).json({
    success: true,
    count: contacts.length,
    contacts,
  });
});

export const getContactById = asyncHandler(async (req, res) => {
  const contact = await Contact.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!contact) {
    throw ApiError.notFound("Contact not found");
  }

  res.status(200).json({
    success: true,
    contact,
  });
});

export const updateContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!contact) {
    throw ApiError.notFound("Contact not found");
  }

  const { name, title, jobTitle, company, email, phone, tags, favorite, notes } =
    req.body;

  if (name !== undefined) contact.name = name.trim();
  if (title !== undefined || jobTitle !== undefined) {
    const t = title !== undefined ? title : jobTitle;
    contact.title = t;
    contact.jobTitle = t;
  }
  if (company !== undefined) contact.company = company.trim();
  if (email !== undefined) contact.email = email.trim();
  if (phone !== undefined) contact.phone = phone.trim();
  if (tags !== undefined) contact.tags = Array.isArray(tags) ? tags : [];
  if (favorite !== undefined) contact.favorite = Boolean(favorite);
  if (notes !== undefined) contact.notes = notes;

  await contact.save();

  res.status(200).json({
    success: true,
    message: "Contact updated successfully",
    contact,
  });
});

export const deleteContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!contact) {
    throw ApiError.notFound("Contact not found");
  }

  res.status(200).json({
    success: true,
    message: "Contact deleted successfully",
  });
});
