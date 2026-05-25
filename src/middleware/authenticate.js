const { AppError } = require("../utils/app-error");
const { verifyAuthToken } = require("../utils/auth-token");

const authenticate = (req, res, next) => {
  const authHeader = req.get("authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new AppError("Authentication required", 401));
  }

  const token = authHeader.slice("Bearer ".length).trim();

  if (!token) {
    return next(new AppError("Authentication required", 401));
  }

  try {
    const payload = verifyAuthToken(token);

    req.user = {
      id: payload.sub,
      email: payload.email,
    };

    return next();
  } catch (error) {
    return next(new AppError("Invalid or expired token", 401));
  }
};

module.exports = { authenticate };
