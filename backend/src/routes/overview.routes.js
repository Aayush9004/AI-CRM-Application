import { Router } from "express";
import { protect } from "../middleware/auth.middleware.js";
import { getOverview } from "../controllers/overview.controller.js";

const router = Router();

// GET /api/v1/overview and /api/overview
router.get("/", protect, getOverview);

// Also support /overview alias if mounted under /analytics
router.get("/overview", protect, getOverview);

export default router;
