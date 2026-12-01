import { Router } from "express";
import { body } from "express-validator";
import * as taskController from "../controllers/task.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validate.middleware.js";

const router = Router();

const createTaskValidation = [
  body("title").trim().notEmpty().withMessage("Task title is required"),
  validateRequest,
];

router
  .route("/")
  .post(protect, createTaskValidation, taskController.createTask)
  .get(protect, taskController.getTasks);

router
  .route("/:id")
  .get(protect, taskController.getTaskById)
  .put(protect, taskController.updateTask)
  .patch(protect, taskController.updateTask)
  .delete(protect, taskController.deleteTask);

export default router;
