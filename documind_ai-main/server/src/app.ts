import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { documentRouter } from "./routes/document.routes.js";
import { errorHandler } from "./middleware/error-handler.js";
import { analysisRouter } from "./routes/analysis.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import type { ApiResponse } from "./types/api.js";

const app = express();

app.use(helmet());
app.disable("x-powered-by");
app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, origin === undefined || env.CORS_ORIGINS.includes(origin));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 600,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/analysis", analysisRouter);
app.use("/api/documents", documentRouter);

app.use((_req, res) => {
  const response: ApiResponse<never> = {
    success: false,
    error: { message: "Route not found" },
  };

  res.status(404).json(response);
});

app.use(errorHandler);

export { app };
