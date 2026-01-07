import { Response, NextFunction } from "express";
import { AuthedRequest } from "./auth";

export const roleMiddleware =
  (allowed: Array<"manager" | "employee">) =>
  (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ message: "Unauthorized" });
    if (!allowed.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    next();
  };
