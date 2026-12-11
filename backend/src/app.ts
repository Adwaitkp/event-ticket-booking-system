import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { User } from "./models";
import { authenticate, eventsRouter, bookingsRouter } from "./events";

export const app = express();
app.use(cors());
app.use(express.json());
const secret = () =>
  process.env.JWT_SECRET ||
  (process.env.NODE_ENV === "test"
    ? "test-secret"
    : (() => {
        throw new Error("JWT_SECRET is required");
      })());
const registerSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  password: z.string().min(8),
});
const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});
function token(user: any) {
  return jwt.sign({ sub: String(user._id), role: user.role }, secret(), {
    expiresIn: "1d",
  });
}
function publicUser(user: any) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
app.post("/api/auth/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success)
      return res
        .status(400)
        .json({
          error:
            "Valid name, email and password of at least 8 characters required",
        });
    const email = parsed.data.email.toLowerCase();
    const user = await User.create({
      ...parsed.data,
      email,
      password: await bcrypt.hash(parsed.data.password, 10),
    });
    return res.status(201).json({ user: publicUser(user), token: token(user) });
  } catch (err) {
    next(err);
  }
});
app.post("/api/auth/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ error: "Valid credentials required" });
    const user = await User.findOne({ email: parsed.data.email.toLowerCase() });
    if (!user || !(await bcrypt.compare(parsed.data.password, user.password)))
      return res.status(401).json({ error: "Invalid credentials" });
    return res.json({ user: publicUser(user), token: token(user) });
  } catch (err) {
    next(err);
  }
});
app.use("/api/events", authenticate, eventsRouter);
app.use("/api/bookings", authenticate, bookingsRouter);
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.code === 11000)
    return res
      .status(409)
      .json({ error: "Email or event code already exists" });
  if (err?.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
});
