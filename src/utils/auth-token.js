const jwt = require("jsonwebtoken");
const { env } = require("../config/env");

const getJwtSecret = () => {
  if (env.jwtSecret) {
    return env.jwtSecret;
  }

  return "dev-only-api-monitoring-secret-change-before-production";
};

const signAuthToken = (user) => {
  return jwt.sign(
    {
      email: user.email,
    },
    getJwtSecret(),
    {
      subject: user.id,
      expiresIn: env.jwtExpiresIn,
    }
  );
};

const verifyAuthToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};

module.exports = {
  signAuthToken,
  verifyAuthToken,
};
