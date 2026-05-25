const {
  createMonitor,
  deleteMonitor,
  getMonitor,
  listMonitors,
  pauseMonitor,
  resumeMonitor,
  updateMonitor,
} = require("../services/monitor.service");
const {
  listCheckResults,
  runMonitorCheck,
} = require("../services/check-runner.service");
const { listMonitorIncidents } = require("../services/incident.service");
const { getMonitorMetrics } = require("../services/metrics.service");

const create = async (req, res, next) => {
  try {
    const monitor = await createMonitor(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.body
    );

    res.status(201).json({
      message: "Monitor created successfully",
      data: {
        monitor,
      },
    });
  } catch (error) {
    next(error);
  }
};

const list = async (req, res, next) => {
  try {
    const result = await listMonitors(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.query
    );

    res.status(200).json({
      data: {
        monitors: result.items,
        pagination: result.pagination,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getOne = async (req, res, next) => {
  try {
    const monitor = await getMonitor(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.params.monitorId
    );

    res.status(200).json({
      data: {
        monitor,
      },
    });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const monitor = await updateMonitor(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.params.monitorId,
      req.validated.body
    );

    res.status(200).json({
      message: "Monitor updated successfully",
      data: {
        monitor,
      },
    });
  } catch (error) {
    next(error);
  }
};

const pause = async (req, res, next) => {
  try {
    const monitor = await pauseMonitor(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.params.monitorId
    );

    res.status(200).json({
      message: "Monitor paused successfully",
      data: {
        monitor,
      },
    });
  } catch (error) {
    next(error);
  }
};

const resume = async (req, res, next) => {
  try {
    const monitor = await resumeMonitor(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.params.monitorId
    );

    res.status(200).json({
      message: "Monitor resumed successfully",
      data: {
        monitor,
      },
    });
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    await deleteMonitor(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.params.monitorId
    );

    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

const runCheck = async (req, res, next) => {
  try {
    const result = await runMonitorCheck(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.params.monitorId
    );

    res.status(201).json({
      message: "Monitor check completed",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const listChecks = async (req, res, next) => {
  try {
    const result = await listCheckResults(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.params.monitorId,
      req.validated.query
    );

    res.status(200).json({
      data: {
        checkResults: result.items,
        pagination: result.pagination,
      },
    });
  } catch (error) {
    next(error);
  }
};

const listIncidents = async (req, res, next) => {
  try {
    const result = await listMonitorIncidents(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.params.monitorId,
      req.validated.query
    );

    res.status(200).json({
      data: {
        incidents: result.items,
        pagination: result.pagination,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getMetrics = async (req, res, next) => {
  try {
    const metrics = await getMonitorMetrics(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.params.monitorId,
      req.validated.query
    );

    res.status(200).json({
      data: {
        metrics,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  create,
  getOne,
  getMetrics,
  list,
  listChecks,
  listIncidents,
  pause,
  remove,
  resume,
  runCheck,
  update,
};
