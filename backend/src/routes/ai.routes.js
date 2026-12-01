import { Router } from "express";
import * as aiController from "../controllers/ai.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

// AI configuration status
router.get("/status", aiController.getStatus);

// Lead summary / analysis (supports both frontend route and /leads/:id/analyze)
router.post("/lead-summary", protect, aiController.analyzeLead);
router.post("/leads/:id/analyze", protect, aiController.analyzeLead);

// Email generator (supports both frontend route and /email-draft)
router.post("/generate-email", protect, aiController.draftEmail);
router.post("/email-draft", protect, aiController.draftEmail);

// Sales insights (supports both POST and GET)
router.post("/sales-insights", protect, aiController.getSalesInsights);
router.get("/sales-insights", protect, aiController.getSalesInsights);

export default router;
