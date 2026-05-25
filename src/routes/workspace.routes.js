const { Router } = require("express");

const {
  create,
  getOne,
  list,
  listMembers,
  update,
} = require("../controllers/workspace.controller");
const { authenticate } = require("../middleware/authenticate");
const { validateRequest } = require("../middleware/validate-request");
const alertRoutes = require("./alert.routes");
const incidentRoutes = require("./incident.routes");
const metricsRoutes = require("./metrics.routes");
const monitorRoutes = require("./monitor.routes");
const {
  createWorkspaceSchema,
  listWorkspaceMembersSchema,
  listWorkspacesSchema,
  updateWorkspaceSchema,
  workspaceParamsSchema,
} = require("../validations/workspace.validation");

const router = Router();

router.use(authenticate);

router.use("/:workspaceId", alertRoutes);
router.use("/:workspaceId", metricsRoutes);
router.use("/:workspaceId/monitors", monitorRoutes);
router.use("/:workspaceId/incidents", incidentRoutes);
router.get("/", validateRequest(listWorkspacesSchema), list);
router.post("/", validateRequest(createWorkspaceSchema), create);
router.get("/:workspaceId", validateRequest(workspaceParamsSchema), getOne);
router.patch("/:workspaceId", validateRequest(updateWorkspaceSchema), update);
router.get("/:workspaceId/members", validateRequest(listWorkspaceMembersSchema), listMembers);

module.exports = router;
