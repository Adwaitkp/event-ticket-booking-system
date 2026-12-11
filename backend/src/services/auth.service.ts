import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models";
import { AppError } from "./errors";

export function jwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === "test") return "test-secret";
  throw new Error("JWT_SECRET is required");
}
function session(user: any) {
  return {
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    token: jwt.sign({ sub: String(user._id), role: user.role }, jwtSecret(), {
      expiresIn: "1d",
    }),
  };
}
export async function register(data: {
  name: string;
  email: string;
  password: string;
}) {
  const user = await User.create({
    ...data,
    email: data.email.toLowerCase(),
    password: await bcrypt.hash(data.password, 10),
  });
  return session(user);
}
export async function login(data: { email: string; password: string }) {
  const user = await User.findOne({ email: data.email.toLowerCase() });
  if (!user || !(await bcrypt.compare(data.password, user.password)))
    throw new AppError(401, "Invalid credentials");
  return session(user);
}
