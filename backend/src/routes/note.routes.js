import { Router } from "express";
import { body } from "express-validator";
import * as noteController from "../controllers/note.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validate.middleware.js";

const router = Router();

const createNoteValidation = [
  body("content").trim().notEmpty().withMessage("Note content is required"),
  validateRequest,
];

router
  .route("/")
  .post(protect, createNoteValidation, noteController.createNote)
  .get(protect, noteController.getNotes);

router
  .route("/:id")
  .get(protect, noteController.getNoteById)
  .put(protect, noteController.updateNote)
  .patch(protect, noteController.updateNote)
  .delete(protect, noteController.deleteNote);

export default router;
