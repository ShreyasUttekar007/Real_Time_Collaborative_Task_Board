import { z } from "zod";

export const registerSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6),
  role: z.enum(["manager", "employee"]),
});

export const loginSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(1),
});

export const createTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  assigned_to: z.number().int().positive().optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
});

export const employeeUpdateTaskSchema = z.object({
  status: z.enum(["todo", "in_progress", "done"]),
});

export const managerUpdateTaskSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  assigned_to: z.number().int().positive().optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
});
