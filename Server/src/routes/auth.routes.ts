import { Router } from "express";
import { pool } from "../db/pool";
import { hashPassword, comparePassword } from "../utils/hash";
import { signToken } from "../utils/jwt";
import { validateBody } from "../validation/validate";
import { registerSchema, loginSchema } from "../validation/schemas";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

/**
 * Register (for testing / setup)
 */
router.post("/register", validateBody(registerSchema), asyncHandler(async (req, res) => {
  const { username, password, role } = req.body;

  if (!username || !password || !role) {
    return res.status(400).json({ message: "Missing fields" });
  }

  const hashed = await hashPassword(password);

  const result = await pool.query(
    `INSERT INTO users (username, password_hash, role)
     VALUES ($1, $2, $3)
     RETURNING id, role`,
    [username, hashed, role]
  );

  res.json({ ok: true, user: result.rows[0] });
}));

/**
 * Login
 */
router.post("/login", validateBody(loginSchema), asyncHandler(async (req, res) => {
  const { username, password } = req.body;

  const result = await pool.query(
    "SELECT id, password_hash, role FROM users WHERE username = $1",
    [username]
  );

  const user = result.rows[0];
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const valid = await comparePassword(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = signToken({
    userId: user.id,
    role: user.role,
  });

  res.json({ ok: true, token, role: user.role });
}));

export default router;
