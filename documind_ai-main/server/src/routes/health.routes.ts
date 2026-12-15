import { Router } from "express";
import type { ApiResponse, HealthStatus } from "../types/api.js";

const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  const response: ApiResponse<HealthStatus> = {
    success: true,
    data: {
      status: "ok",
      timestamp: new Date().toISOString(),
    },
  };

  res.status(200).json(response);
});

export { healthRouter };
