import { Router } from "express";
import { body } from "express-validator";
import * as contactController from "../controllers/contact.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validate.middleware.js";

const router = Router();

const createContactValidation = [
  body("name").trim().notEmpty().withMessage("Contact name is required"),
  validateRequest,
];

router
  .route("/")
  .post(protect, createContactValidation, contactController.createContact)
  .get(protect, contactController.getContacts);

router
  .route("/:id")
  .get(protect, contactController.getContactById)
  .put(protect, contactController.updateContact)
  .patch(protect, contactController.updateContact)
  .delete(protect, contactController.deleteContact);

export default router;
