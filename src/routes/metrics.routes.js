const { Router } = require("express");

const {
  getWorkspaceSummary,
} = require("../controllers/metrics.controller");
const { validateRequest } = require("../middleware/validate-request");
const { workspaceMetricsSchema } = require("../validations/metrics.validation");

const router = Router({ mergeParams: true });

router.get("/metrics/summary", validateRequest(workspaceMetricsSchema), getWorkspaceSummary);

module.exports = router;
