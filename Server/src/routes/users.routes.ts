import { Router } from "express";
import { pool } from "../db/pool";
import { authMiddleware, AuthedRequest } from "../middleware/auth";
import { roleMiddleware } from "../middleware/role";
import { asyncHandler } from "../utils/asyncHandler";
import { hashPassword } from "../utils/hash";

const router = Router();

// must be logged in
router.use(authMiddleware);

// only manager can access everything here
router.use(roleMiddleware(["manager"]));

/**
 * GET /users
 * List users (manager only)
 */
router.get(
  "/",
  asyncHandler(async (_req: AuthedRequest, res) => {
    const result = await pool.query(
      `SELECT id, username, role
       FROM users
       ORDER BY id ASC`
    );

    return res.json({ ok: true, users: result.rows });
  })
);

/**
 * POST /users
 * Create user (manager only)
 * body: { username, password, role }
 */
router.post(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const { username, password, role } = req.body as {
      username?: string;
      password?: string;
      role?: "manager" | "employee";
    };

    if (!username || !password || !role) {
      return res.status(400).json({ message: "Missing fields" });
    }

    const hashed = await hashPassword(password);

    try {
      const result = await pool.query(
        `INSERT INTO users (username, password_hash, role)
         VALUES ($1, $2, $3)
         RETURNING id, username, role`,
        [username, hashed, role]
      );

      return res.json({ ok: true, user: result.rows[0] });
    } catch (e: any) {
      // If you have UNIQUE(username) constraint, handle friendly message
      if (e?.code === "23505") {
        return res.status(409).json({ message: "Username already exists" });
      }
      throw e;
    }
  })
);

/**
 * PUT /users/:id
 * Update user (manager only)
 * body: { username?, password?, role? }
 */
router.put(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    if (!id || Number.isNaN(id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    const { username, password, role } = req.body as {
      username?: string;
      password?: string;
      role?: "manager" | "employee";
    };

    if (!username && !password && !role) {
      return res.status(400).json({ message: "Nothing to update" });
    }

    // Optional safety: prevent manager from deleting/demoting self unintentionally
    // const me = req.user?.userId;
    // if (me === id && role === "employee") {
    //   return res.status(400).json({ message: "You cannot change your own role." });
    // }

    const sets: string[] = [];
    const values: any[] = [];
    let i = 1;

    if (username) {
      sets.push(`username = $${i++}`);
      values.push(username);
    }

    if (role) {
      sets.push(`role = $${i++}`);
      values.push(role);
    }

    if (password) {
      const hashed = await hashPassword(password);
      sets.push(`password_hash = $${i++}`);
      values.push(hashed);
    }

    values.push(id);

    try {
      const result = await pool.query(
        `UPDATE users
         SET ${sets.join(", ")}
         WHERE id = $${i}
         RETURNING id, username, role`,
        values
      );

      const user = result.rows[0];
      if (!user) return res.status(404).json({ message: "User not found" });

      return res.json({ ok: true, user });
    } catch (e: any) {
      if (e?.code === "23505") {
        return res.status(409).json({ message: "Username already exists" });
      }
      throw e;
    }
  })
);

/**
 * DELETE /users/:id
 * Delete user (manager only)
 */
router.delete(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    if (!id || Number.isNaN(id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    // Prevent deleting self (recommended)
    if (req.user?.userId === id) {
      return res.status(400).json({ message: "You cannot delete yourself" });
    }

    const result = await pool.query(
      `DELETE FROM users WHERE id = $1 RETURNING id`,
      [id]
    );

    const row = result.rows[0];
    if (!row) return res.status(404).json({ message: "User not found" });

    return res.json({ ok: true, id: row.id });
  })
);

export default router;
