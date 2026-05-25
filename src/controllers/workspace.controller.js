const {
  createWorkspace,
  getWorkspace,
  listWorkspaceMembers,
  listWorkspaces,
  updateWorkspace,
} = require("../services/workspace.service");

const create = async (req, res, next) => {
  try {
    const workspace = await createWorkspace(req.user.id, req.validated.body);

    res.status(201).json({
      message: "Workspace created successfully",
      data: {
        workspace,
      },
    });
  } catch (error) {
    next(error);
  }
};

const list = async (req, res, next) => {
  try {
    const result = await listWorkspaces(req.user.id, req.validated.query);

    res.status(200).json({
      data: {
        workspaces: result.items,
        pagination: result.pagination,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getOne = async (req, res, next) => {
  try {
    const workspace = await getWorkspace(req.user.id, req.validated.params.workspaceId);

    res.status(200).json({
      data: {
        workspace,
      },
    });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const workspace = await updateWorkspace(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.body
    );

    res.status(200).json({
      message: "Workspace updated successfully",
      data: {
        workspace,
      },
    });
  } catch (error) {
    next(error);
  }
};

const listMembers = async (req, res, next) => {
  try {
    const result = await listWorkspaceMembers(
      req.user.id,
      req.validated.params.workspaceId,
      req.validated.query
    );

    res.status(200).json({
      data: {
        members: result.items,
        pagination: result.pagination,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  create,
  getOne,
  list,
  listMembers,
  update,
};
