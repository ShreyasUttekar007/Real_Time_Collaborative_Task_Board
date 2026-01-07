import { Router } from "express";
import { pool } from "../db/pool";
import { authMiddleware, AuthedRequest } from "../middleware/auth";
import { getIO } from "../sockets/io";
import { validateBody } from "../validation/validate";
import {
  createTaskSchema,
  employeeUpdateTaskSchema,
  managerUpdateTaskSchema,
} from "../validation/schemas";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

// All task routes require login
router.use(authMiddleware);

/**
 * GET /tasks
 * Manager -> all tasks
 * Employee -> only assigned tasks
 */
router.get(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const { userId, role } = req.user!;

    if (role === "manager") {
      const result = await pool.query(
        `SELECT t.*, u.username AS assigned_username
         FROM tasks t
         LEFT JOIN users u ON t.assigned_to = u.id
         ORDER BY t.id DESC`
      );
      return res.json({ ok: true, tasks: result.rows });
    }

    const result = await pool.query(
      `SELECT t.*, u.username AS assigned_username
       FROM tasks t
       LEFT JOIN users u ON t.assigned_to = u.id
       WHERE t.assigned_to = $1
       ORDER BY t.id DESC`,
      [userId]
    );

    return res.json({ ok: true, tasks: result.rows });
  })
);

/**
 * POST /tasks/new-task (Manager only)
 * Create + assign task
 */
router.post(
  "/new-task",
  validateBody(createTaskSchema),
  asyncHandler(async (req: AuthedRequest, res) => {
    const { userId, role } = req.user!;
    if (role !== "manager") {
      return res.status(403).json({ message: "Only manager can create tasks" });
    }

    const { title, description, assigned_to, status } = req.body;

    // validateBody already ensures title exists, but keeping is fine
    if (!title) return res.status(400).json({ message: "Title is required" });

    // ✅ Friendly check to prevent FK crash
    if (assigned_to) {
      const u = await pool.query("SELECT id FROM users WHERE id = $1", [
        assigned_to,
      ]);
      if (u.rowCount === 0) {
        return res.status(400).json({ message: "assigned_to user not found" });
      }
    }

    const result = await pool.query(
      `INSERT INTO tasks (title, description, assigned_to, created_by, status)
       VALUES ($1, $2, $3, $4, COALESCE($5::task_status, 'todo'::task_status))
       RETURNING *`,
      [title, description ?? null, assigned_to ?? null, userId, status ?? null]
    );

    getIO().emit("task_created", result.rows[0]);

    return res.json({ ok: true, task: result.rows[0] });
  })
);

/**
 * PUT /tasks/:id
 * Manager -> update anything
 * Employee -> can only update status for assigned task
 */
router.put(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const { userId, role } = req.user!;
    const taskId = Number(req.params.id);

    if (!Number.isFinite(taskId)) {
      return res.status(400).json({ message: "Invalid task id" });
    }

    // Fetch task to enforce rules
    const existing = await pool.query("SELECT * FROM tasks WHERE id = $1", [
      taskId,
    ]);
    const task = existing.rows[0];

    if (!task) return res.status(404).json({ message: "Task not found" });

    if (role === "employee") {
      // ✅ Use employeeUpdateTaskSchema here
      const parsed = employeeUpdateTaskSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          message: "Validation error",
          errors: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        });
      }

      // Employee can only update status, and only if assigned to them
      if (task.assigned_to !== userId) {
        return res.status(403).json({ message: "Not your task" });
      }

      const { status } = parsed.data;

      const updated = await pool.query(
        `UPDATE tasks
         SET status = $1::task_status, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [status, taskId]
      );

      getIO().emit("task_updated", updated.rows[0]);
      return res.json({ ok: true, task: updated.rows[0] });
    }

    // Manager can update fields
    // ✅ Use managerUpdateTaskSchema here
    const parsed = managerUpdateTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: "Validation error",
        errors: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      });
    }

    const { title, description, status, assigned_to } = parsed.data;

    // ✅ Friendly check to prevent FK crash when manager reassigns
    if (assigned_to) {
      const u = await pool.query("SELECT id FROM users WHERE id = $1", [
        assigned_to,
      ]);
      if (u.rowCount === 0) {
        return res.status(400).json({ message: "assigned_to user not found" });
      }
    }

    const updated = await pool.query(
      `UPDATE tasks
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           status = COALESCE($3::task_status, status),
           assigned_to = COALESCE($4, assigned_to),
           updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [
        title ?? null,
        description ?? null,
        status ?? null,
        assigned_to ?? null,
        taskId,
      ]
    );

    getIO().emit("task_updated", updated.rows[0]);
    return res.json({ ok: true, task: updated.rows[0] });
  })
);

/**
 * DELETE /tasks/:id (Manager only)
 */
router.delete(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const { role } = req.user!;
    const taskId = Number(req.params.id);

    if (role !== "manager") {
      return res.status(403).json({ message: "Only manager can delete tasks" });
    }

    await pool.query("DELETE FROM tasks WHERE id = $1", [taskId]);

    getIO().emit("task_deleted", { id: taskId });

    return res.json({ ok: true });
  })
);

export default router;
