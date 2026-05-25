const { Router } = require("express");

const {
  createChannel,
  listChannels,
  listEvents,
  removeChannel,
  updateChannel,
} = require("../controllers/alert.controller");
const { validateRequest } = require("../middleware/validate-request");
const {
  channelParamsSchema,
  createAlertChannelSchema,
  listAlertChannelsSchema,
  listAlertEventsSchema,
  updateAlertChannelSchema,
} = require("../validations/alert.validation");

const router = Router({ mergeParams: true });

router.get("/alert-channels", validateRequest(listAlertChannelsSchema), listChannels);
router.post("/alert-channels", validateRequest(createAlertChannelSchema), createChannel);
router.patch(
  "/alert-channels/:channelId",
  validateRequest(updateAlertChannelSchema),
  updateChannel
);
router.delete("/alert-channels/:channelId", validateRequest(channelParamsSchema), removeChannel);
router.get("/alert-events", validateRequest(listAlertEventsSchema), listEvents);

module.exports = router;
