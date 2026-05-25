const { Router } = require("express");
const { checkDatabase } = require("../config/prisma");

const router = Router();

router.get("/", (req, res) => {
  res.status(200).json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

router.get("/db", async (req, res, next) => {
  try {
    await checkDatabase();

    res.status(200).json({
      status: "ok",
      database: "connected",
    });
  } catch (error) {
    error.statusCode = 503;
    error.message = "Database connection failed";
    next(error);
  }
});

module.exports = router;
