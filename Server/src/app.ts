import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { pool } from "./db/pool";
import authRoutes from "./routes/auth.routes";
import tasksRoutes from "./routes/tasks.routes";
import usersRoutes from "./routes/users.routes";
import { errorHandler } from "./middleware/error";

dotenv.config();

const app = express();

app.use(express.json());

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "*",
    credentials: true,
  })
);

app.use("/auth", authRoutes);
app.use("/tasks", tasksRoutes);
app.use("/users", usersRoutes);
app.use(errorHandler)

app.get("/health", (_req, res) => {
  res.json({ ok: true, message: "Backend running ✅" });
});

app.get("/db-test", async (_req, res) => {
  const result = await pool.query("SELECT NOW() as now");
  res.json({ ok: true, now: result.rows[0].now });
});

// ✅ MUST be last
app.use(errorHandler);

export default app;
