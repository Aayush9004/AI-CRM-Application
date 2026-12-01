import { asyncHandler } from "../utils/asyncHandler.js";
import { getDashboardOverview } from "../services/overview.service.js";

export const getOverview = asyncHandler(async (req, res) => {
  const overview = await getDashboardOverview(req.user._id);
  res.status(200).json(overview);
});
