const { Router } = require("express");

const {
  getOne,
  listForWorkspace,
} = require("../controllers/incident.controller");
const { validateRequest } = require("../middleware/validate-request");
const {
  incidentParamsSchema,
  listWorkspaceIncidentsSchema,
} = require("../validations/incident.validation");

const router = Router({ mergeParams: true });

router.get("/", validateRequest(listWorkspaceIncidentsSchema), listForWorkspace);
router.get("/:incidentId", validateRequest(incidentParamsSchema), getOne);

module.exports = router;
