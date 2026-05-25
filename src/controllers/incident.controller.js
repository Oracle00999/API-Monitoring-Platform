const {
  getIncident,
  listMonitorIncidents,
  listWorkspaceIncidents,
} = require("../services/incident.service");

const listForWorkspace = async (req, res, next) => {
  try {
    const result = await listWorkspaceIncidents(
      req.user.id,
      req.validated.params.workspaceId,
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

const listForMonitor = async (req, res, next) => {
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

const getOne = async (req, res, next) => {
  try {
    const incident = await getIncident(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.params.incidentId
    );

    res.status(200).json({
      data: {
        incident,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOne,
  listForMonitor,
  listForWorkspace,
};
