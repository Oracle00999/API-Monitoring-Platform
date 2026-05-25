const getPagination = ({ page = 1, limit = 20 }) => {
  const normalizedPage = Math.max(Number(page) || 1, 1);
  const normalizedLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);

  return {
    page: normalizedPage,
    limit: normalizedLimit,
    skip: (normalizedPage - 1) * normalizedLimit,
  };
};

const buildPaginationMeta = ({ page, limit, total }) => ({
  page,
  limit,
  total,
  totalPages: total === 0 ? 0 : Math.ceil(total / limit),
});

const paginate = async ({ page, limit, count, findMany }) => {
  const pagination = getPagination({ page, limit });
  const [total, items] = await Promise.all([
    count(),
    findMany({
      skip: pagination.skip,
      take: pagination.limit,
    }),
  ]);

  return {
    items,
    pagination: buildPaginationMeta({
      page: pagination.page,
      limit: pagination.limit,
      total,
    }),
  };
};

module.exports = {
  buildPaginationMeta,
  getPagination,
  paginate,
};
