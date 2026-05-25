const { Router } = require("express");

const {
  create,
  getMetrics,
  getOne,
  list,
  listChecks,
  listIncidents,
  pause,
  remove,
  resume,
  runCheck,
  update,
} = require("../controllers/monitor.controller");
const { manualCheckRateLimiter } = require("../middleware/rate-limiters");
const { validateRequest } = require("../middleware/validate-request");
const {
  listMonitorIncidentsSchema,
} = require("../validations/incident.validation");
const {
  monitorMetricsSchema,
} = require("../validations/metrics.validation");
const {
  createMonitorSchema,
  listCheckResultsSchema,
  listMonitorsSchema,
  monitorParamsSchema,
  updateMonitorSchema,
} = require("../validations/monitor.validation");

const router = Router({ mergeParams: true });

router.get("/", validateRequest(listMonitorsSchema), list);
router.post("/", validateRequest(createMonitorSchema), create);
router.get("/:monitorId", validateRequest(monitorParamsSchema), getOne);
router.get("/:monitorId/metrics", validateRequest(monitorMetricsSchema), getMetrics);
router.get("/:monitorId/checks", validateRequest(listCheckResultsSchema), listChecks);
router.get("/:monitorId/incidents", validateRequest(listMonitorIncidentsSchema), listIncidents);
router.post(
  "/:monitorId/check",
  manualCheckRateLimiter,
  validateRequest(monitorParamsSchema),
  runCheck
);
router.patch("/:monitorId", validateRequest(updateMonitorSchema), update);
router.patch("/:monitorId/pause", validateRequest(monitorParamsSchema), pause);
router.patch("/:monitorId/resume", validateRequest(monitorParamsSchema), resume);
router.delete("/:monitorId", validateRequest(monitorParamsSchema), remove);

module.exports = router;
