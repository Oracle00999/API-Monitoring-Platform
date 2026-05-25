const { z } = require("zod");

const emailSchema = z
  .string()
  .trim()
  .email()
  .transform((email) => email.toLowerCase());

const registerSchema = z.object({
  body: z.object({
    email: emailSchema,
    password: z.string().min(8).max(128),
    name: z.string().trim().min(1).max(100).optional(),
  }),
});

const loginSchema = z.object({
  body: z.object({
    email: emailSchema,
    password: z.string().min(1).max(128),
  }),
});

module.exports = {
  registerSchema,
  loginSchema,
};
