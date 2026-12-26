import cors from "cors";
import express from "express";
import helmet from "helmet";

import { allowedOrigins } from "./config/env";
import { NotFoundError } from "./errors";
import { errorHandler } from "./middleware/errorHandler";
import branchesRouter from "./routes/branches";
import healthRouter from "./routes/health";
import meRouter from "./routes/me";
import staffSchedulesRouter from "./routes/staffSchedules";
import staffRouter from "./routes/staff";
const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error("Origin not allowed."));
  }
}));

app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({
    success: true,
    service: "GeraldZone Backend",
    message: "API is ready."
  });
});

app.use("/api/health", healthRouter);
app.use("/api/me", meRouter);
app.use("/api/branches", branchesRouter);
app.use("/api/staff-schedules", staffSchedulesRouter);
app.use("/api/staff", staffRouter);


// Convert unmatched routes into the shared error format.
app.use((_req, _res, next) => {
  next(new NotFoundError("API endpoint not found."));
});

// Express error handler must remain last.
app.use(errorHandler);

export default app;


