const {
  createAlertChannel,
  deleteAlertChannel,
  listAlertChannels,
  updateAlertChannel,
} = require("../services/alert-channel.service");
const { listAlertEvents } = require("../services/alert.service");

const createChannel = async (req, res, next) => {
  try {
    const alertChannel = await createAlertChannel(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.body
    );

    res.status(201).json({
      message: "Alert channel created successfully",
      data: {
        alertChannel,
      },
    });
  } catch (error) {
    next(error);
  }
};

const listChannels = async (req, res, next) => {
  try {
    const result = await listAlertChannels(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.query
    );

    res.status(200).json({
      data: {
        alertChannels: result.items,
        pagination: result.pagination,
      },
    });
  } catch (error) {
    next(error);
  }
};

const updateChannel = async (req, res, next) => {
  try {
    const alertChannel = await updateAlertChannel(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.params.channelId,
      req.validated.body
    );

    res.status(200).json({
      message: "Alert channel updated successfully",
      data: {
        alertChannel,
      },
    });
  } catch (error) {
    next(error);
  }
};

const removeChannel = async (req, res, next) => {
  try {
    await deleteAlertChannel(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.params.channelId
    );

    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

const listEvents = async (req, res, next) => {
  try {
    const result = await listAlertEvents(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.query
    );

    res.status(200).json({
      data: {
        alertEvents: result.items,
        pagination: result.pagination,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createChannel,
  listChannels,
  listEvents,
  removeChannel,
  updateChannel,
};
