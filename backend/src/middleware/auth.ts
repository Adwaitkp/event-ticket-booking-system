import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models";
import { jwtSecret } from "../services/auth.service";
export type AuthRequest = Request & { user?: { id: string; role: string } };
export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new Error();
    const payload = jwt.verify(header.slice(7), jwtSecret()) as jwt.JwtPayload;
    const user = await User.findById(payload.sub);
    if (!user) throw new Error();
    req.user = { id: user.id, role: user.role };
    next();
  } catch {
    res.status(401).json({ error: "Authentication required" });
  }
}
export function requireAdmin(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  if (req.user?.role !== "admin")
    return res.status(403).json({ error: "Admin access required" });
  next();
}
