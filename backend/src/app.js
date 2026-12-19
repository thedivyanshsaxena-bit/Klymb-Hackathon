import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { corsOptions } from "./config/cors.js";
import apiRoutes from "./routes/index.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

const app = express();

// Trust first reverse proxy (Render, Railway, etc.) so rate limiting & req.ip work accurately
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// CORS protection
app.use(cors(corsOptions));

// Body parsers with sensible size limit
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// General API rate limiter
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many requests. Please slow down and try again shortly.",
    },
  },
});
app.use("/api", generalLimiter);

// Mount API routes
app.use("/api", apiRoutes);

// 404 & centralized error handlers
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
