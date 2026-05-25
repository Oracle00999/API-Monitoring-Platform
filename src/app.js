const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const pinoHttp = require("pino-http");

const { logger } = require("./config/logger");
const authRoutes = require("./routes/auth.routes");
const healthRoutes = require("./routes/health.routes");
const workspaceRoutes = require("./routes/workspace.routes");
const { corsOptions } = require("./config/cors");
const { errorHandler } = require("./middleware/error-handler");
const { notFoundHandler } = require("./middleware/not-found");
const { apiRateLimiter } = require("./middleware/rate-limiters");
const morgan = require("morgan");

const app = express();

app.use(helmet());
app.use(cors(corsOptions));
app.use(pinoHttp({ logger }));
app.use(apiRateLimiter);
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.status(200).json({
    name: "api-monitoring",
    status: "ok",
  });
});

app.use("/auth", authRoutes);
app.use("/health", healthRoutes);
app.use("/workspaces", workspaceRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = { app };
