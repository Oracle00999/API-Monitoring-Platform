const { Router } = require("express");

const { login, me, register } = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/authenticate");
const { authRateLimiter } = require("../middleware/rate-limiters");
const { validateRequest } = require("../middleware/validate-request");
const { loginSchema, registerSchema } = require("../validations/auth.validation");

const router = Router();

router.post("/register", authRateLimiter, validateRequest(registerSchema), register);
router.post("/login", authRateLimiter, validateRequest(loginSchema), login);
router.get("/me", authenticate, me);

module.exports = router;
