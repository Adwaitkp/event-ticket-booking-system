import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "./auth";
export function validId(req: Request, res: Response, next: NextFunction) {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ error: "Invalid ID" });
  next();
}
export const asyncHandler =
  (fn: (req: AuthRequest, res: Response) => Promise<any>) =>
  (req: AuthRequest, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res)).catch(next);
  };
export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err?.code === 11000)
    return res
      .status(409)
      .json({ error: "Email or event code already exists" });
  if (err?.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
}
