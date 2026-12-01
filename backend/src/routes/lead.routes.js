import { Router } from "express";
import { body } from "express-validator";
import * as leadController from "../controllers/lead.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validate.middleware.js";

const router = Router();

const createLeadValidation = [
  body("name").trim().notEmpty().withMessage("Lead name is required"),
  validateRequest,
];

// Kanban reorder route (must precede /:id)
router.patch("/reorder", protect, leadController.reorderLeads);

router
  .route("/")
  .post(protect, createLeadValidation, leadController.createLead)
  .get(protect, leadController.getLeads);

router
  .route("/:id")
  .get(protect, leadController.getLeadById)
  .put(protect, leadController.updateLead)
  .patch(protect, leadController.updateLead)
  .delete(protect, leadController.deleteLead);

export default router;
