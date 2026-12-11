import { Router, Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { Booking, Event, User } from "./models";

export const eventsRouter = Router();
export const bookingsRouter = Router();
type AuthRequest = Request & { user?: { id: string; role: string } };
const eventSchema = z
  .object({
    code: z.string().trim().min(1),
    name: z.string().trim().min(1),
    venue: z.string().trim().min(1),
    category: z.string().trim().min(1),
    date: z.coerce.date(),
    price: z.number().finite().min(0),
    seatsAvailable: z.number().int().min(0),
  })
  .strict();
const positive = z.number().int().min(1);
export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new Error();
    const payload = jwt.verify(
      header.slice(7),
      process.env.JWT_SECRET ||
        (process.env.NODE_ENV === "test" ? "test-secret" : ""),
    ) as jwt.JwtPayload;
    const user = await User.findById(payload.sub);
    if (!user) throw new Error();
    req.user = { id: user.id, role: user.role };
    next();
  } catch {
    res.status(401).json({ error: "Authentication required" });
  }
}
function admin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== "admin")
    return res.status(403).json({ error: "Admin access required" });
  next();
}
function validId(req: Request, res: Response, next: NextFunction) {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ error: "Invalid ID" });
  next();
}
const handler =
  (fn: (req: AuthRequest, res: Response) => Promise<any>) =>
  (req: AuthRequest, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res)).catch(next);
  };
eventsRouter.get(
  "/",
  handler(async (_req, res) =>
    res.json(await Event.find({ deleted: false, date: { $gt: new Date() } }).sort({ date: 1 })),
  ),
);
eventsRouter.get(
  "/search",
  handler(async (req, res) => {
    const q = req.query;
    const filter: any = { deleted: false, date: { $gt: new Date() } };
    for (const key of ["name", "venue", "category"])
      if (typeof q[key] === "string" && q[key])
        filter[key] = {
          $regex: String(q[key]).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
          $options: "i",
        };
    for (const [key, op] of [
      ["startDate", "$gte"],
      ["endDate", "$lte"],
    ] as const) {
      if (q[key]) {
        const d = new Date(String(q[key]));
        if (isNaN(d.getTime()))
          return res.status(400).json({ error: "Invalid date range" });
        filter.date[op] = d;
      }
    }
    for (const [key, op] of [
      ["minPrice", "$gte"],
      ["maxPrice", "$lte"],
    ] as const) {
      if (q[key] !== undefined) {
        const n = Number(q[key]);
        if (!Number.isFinite(n) || n < 0)
          return res.status(400).json({ error: "Invalid price range" });
        (filter.price ||= {})[op] = n;
      }
    }
    return res.json(await Event.find(filter).sort({ date: 1 }));
  }),
);
eventsRouter.post(
  "/",
  admin,
  handler(async (req, res) => {
    const p = eventSchema.safeParse(req.body);
    if (!p.success)
      return res.status(400).json({ error: "Invalid event details" });
    return res.status(201).json(await Event.create(p.data));
  }),
);
eventsRouter.put(
  "/:id",
  admin,
  validId,
  handler(async (req, res) => {
    const p = eventSchema.partial().safeParse(req.body);
    if (!p.success || !Object.keys(p.data).length)
      return res.status(400).json({ error: "Invalid event details" });
    const event = await Event.findOneAndUpdate({ _id: req.params.id, deleted: false }, p.data, {
      new: true,
      runValidators: true,
    });
    return event
      ? res.json(event)
      : res.status(404).json({ error: "Event not found" });
  }),
);
eventsRouter.delete(
  "/:id",
  admin,
  validId,
  handler(async (req, res) => {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const event = await Event.findOneAndUpdate({ _id: req.params.id, deleted: false }, { deleted: true }, { session });
        if (!event) throw Object.assign(new Error("Event not found"), { status: 404 });
        if (await Booking.exists({ event: req.params.id, status: "confirmed" }).session(session))
          throw Object.assign(new Error("Event has confirmed bookings"), { status: 409 });
      });
    } finally { await session.endSession(); }
    return res.json({ message: "Event deleted" });
  }),
);
eventsRouter.post(
  "/:id/add-seats",
  admin,
  validId,
  handler(async (req, res) => {
    const p = positive.safeParse(req.body.seats);
    if (!p.success)
      return res
        .status(400)
        .json({ error: "Seats must be a positive whole number" });
    const e = await Event.findOneAndUpdate(
      { _id: req.params.id, deleted: false },
      { $inc: { seatsAvailable: p.data } },
      { new: true },
    );
    return e ? res.json(e) : res.status(404).json({ error: "Event not found" });
  }),
);
eventsRouter.post(
  "/:id/book",
  validId,
  handler(async (req, res) => {
    const p = positive.safeParse(req.body.tickets);
    if (!p.success)
      return res
        .status(400)
        .json({ error: "Tickets must be a positive whole number" });
    const session = await mongoose.startSession();
    let booking: any;
    try {
      await session.withTransaction(async () => {
        const e = await Event.findOneAndUpdate(
          {
            _id: req.params.id,
            deleted: false,
            date: { $gt: new Date() },
            seatsAvailable: { $gte: p.data },
          },
          { $inc: { seatsAvailable: -p.data } },
          { new: true, session },
        );
        if (!e) {
          const exists = await Event.exists({ _id: req.params.id, deleted: false }).session(
            session,
          );
          throw Object.assign(
            new Error(
              exists
                ? "Event has started or insufficient seats"
                : "Event not found",
            ),
            { status: exists ? 400 : 404 },
          );
        }
        const [record] = await Booking.create(
          [
            {
              user: req.user!.id,
              event: e._id,
              tickets: p.data,
              totalPrice: e.price * p.data,
            },
          ],
          { session },
        );
        booking = record;
      });
    } finally {
      await session.endSession();
    }
    return res.status(201).json(booking);
  }),
);
bookingsRouter.get(
  "/me",
  handler(async (req, res) =>
    res.json(
      await Booking.find({ user: req.user!.id })
        .populate("event")
        .sort({ createdAt: -1 }),
    ),
  ),
);
bookingsRouter.post(
  "/:id/cancel",
  validId,
  handler(async (req, res) => {
    const session = await mongoose.startSession();
    let result: any;
    try {
      await session.withTransaction(async () => {
        const b = await Booking.findById(req.params.id).session(session);
        if (!b)
          throw Object.assign(new Error("Booking not found"), { status: 404 });
        if (String(b.user) !== req.user!.id)
          throw Object.assign(new Error("Only the owner can cancel"), {
            status: 403,
          });
        if (b.status !== "confirmed")
          throw Object.assign(new Error("Booking is already cancelled"), {
            status: 400,
          });
        const e = await Event.findOneAndUpdate(
          { _id: b.event, date: { $gt: new Date() } },
          { $inc: { seatsAvailable: b.tickets } },
          { session },
        );
        if (!e)
          throw Object.assign(
            new Error("Event has started or no longer exists"),
            { status: 400 },
          );
        b.status = "cancelled";
        await b.save({ session });
        result = b;
      });
    } finally {
      await session.endSession();
    }
    return res.json(result);
  }),
);
