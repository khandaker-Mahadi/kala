import "dotenv/config";
import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { ApiError } from "./ai.js";
import { createApiRouter } from "./routes.js";

const DEFAULT_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
];

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function getAllowedOrigins() {
  const raw = process.env.ALLOWED_ORIGINS?.trim();
  if (!raw) return DEFAULT_ORIGINS;
  return raw.split(",").map((origin) => origin.trim()).filter(Boolean);
}

const allowedOrigins = getAllowedOrigins();
const windowMs = parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60_000);
const chatMaxRequests = parsePositiveInt(process.env.RATE_LIMIT_MAX, 30);

const app = express();
app.disable("x-powered-by");

// Vercel sits behind a trusted proxy. This keeps client-IP rate limiting safe
// without enabling trust-proxy behavior on ordinary local development servers.
if (process.env.VERCEL === "1") {
  app.set("trust proxy", 1);
} else if (process.env.TRUST_PROXY?.trim()) {
  const rawTrust = process.env.TRUST_PROXY.trim();
  app.set(
    "trust proxy",
    /^\d+$/.test(rawTrust) ? Number.parseInt(rawTrust, 10) : rawTrust === "true",
  );
}

app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header are server-to-server, curl, or Postman.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(
        new ApiError("Origin not allowed by CORS policy.", 403, "CORS_DENIED"),
      );
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
    maxAge: 86_400,
  }),
);

app.use(express.json({ limit: "1mb" }));

const generalLimiter = rateLimit({
  windowMs,
  limit: Math.max(chatMaxRequests * 4, 120),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many requests. Please slow down and try again shortly.",
    },
  },
});

const chatLimiter = rateLimit({
  windowMs,
  limit: chatMaxRequests,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many chat requests. Please wait a moment and try again.",
    },
  },
});

app.get("/", (_req, res) => {
  res.json({
    success: true,
    data: {
      service: "sara-ai-backend",
      message: "Sara AI API is running. Try /api/health.",
    },
  });
});

app.use("/api", generalLimiter, createApiRouter({ chatRateLimiter: chatLimiter }));

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "Endpoint not found.",
    },
  });
});

app.use((err, _req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
    });
  }

  if (err?.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Request body contains invalid JSON.",
      },
    });
  }

  if (err?.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "Request body exceeds the 1mb size limit.",
      },
    });
  }

  console.error("[sara-ai-backend] Unexpected error:", err?.name || "Error");
  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected server error occurred.",
    },
  });
});

export default app;
