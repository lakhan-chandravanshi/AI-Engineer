import { Router } from "express";
import {
  createAnalysis,
  getAnalysisById,
  getAnalysisHistory,
  getPendingAnalyses,
} from "../controllers/analysis.controller.js";
import { validateParams, validateRequest } from "../middleware/validate-request.js";
import { idParamsSchema } from "../validation/id-params.validation.js";
import { createAnalysisSchema } from "../validation/analysis.validation.js";
import { requireAuth } from "../middleware/authentication.js";

const analysisRouter = Router();

analysisRouter.use(requireAuth);
analysisRouter.get("/", getAnalysisHistory);
analysisRouter.get("/pending", getPendingAnalyses);
analysisRouter.get("/:id", validateParams(idParamsSchema), getAnalysisById);
analysisRouter.post("/", validateRequest(createAnalysisSchema), createAnalysis);

export { analysisRouter };
