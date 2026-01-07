import { Request, Response, NextFunction } from "express";

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  console.error("❌ Error:", err);

  // PostgreSQL errors
  if (err.code) {
    switch (err.code) {
      case "23505": // unique_violation
        return res.status(409).json({
          message: "Duplicate value violates unique constraint",
        });

      case "23503": // foreign_key_violation
        return res.status(400).json({
          message: "Invalid reference (foreign key constraint failed)",
        });

      case "22P02": // invalid_text_representation
        return res.status(400).json({
          message: "Invalid input format",
        });
    }
  }

  // Custom / fallback
  return res.status(500).json({
    message: "Internal Server Error",
  });
};
