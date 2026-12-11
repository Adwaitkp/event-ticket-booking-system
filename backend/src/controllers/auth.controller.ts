import { z } from "zod";
import { asyncHandler } from "../middleware/http";
import * as auth from "../services/auth.service";
const registration = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  password: z.string().min(8),
});
const credentials = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});
export const register = asyncHandler(async (req, res) => {
  const parsed = registration.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({
        error:
          "Valid name, email and password of at least 8 characters required",
      });
  return res.status(201).json(await auth.register(parsed.data));
});
export const login = asyncHandler(async (req, res) => {
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "Valid credentials required" });
  return res.json(await auth.login(parsed.data));
});
