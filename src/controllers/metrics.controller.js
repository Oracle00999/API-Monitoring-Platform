const {
  getMonitorMetrics,
  getWorkspaceMetricsSummary,
} = require("../services/metrics.service");

const getMonitor = async (req, res, next) => {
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

const getWorkspaceSummary = async (req, res, next) => {
  try {
    const summary = await getWorkspaceMetricsSummary(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.query
    );

    res.status(200).json({
      data: {
        summary,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMonitor,
  getWorkspaceSummary,
};
