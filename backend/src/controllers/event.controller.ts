import { z } from "zod";
import { asyncHandler } from "../middleware/http";
import * as events from "../services/event.service";
const schema = z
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
export const list = asyncHandler(async (_req, res) =>
  res.json(await events.listEvents()),
);
export const search = asyncHandler(async (req, res) =>
  res.json(await events.searchEvents(req.query)),
);
export const create = asyncHandler(async (req, res) => {
  const p = schema.safeParse(req.body);
  if (!p.success)
    return res.status(400).json({ error: "Invalid event details" });
  return res.status(201).json(await events.createEvent(p.data));
});
export const update = asyncHandler(async (req, res) => {
  const p = schema.partial().safeParse(req.body);
  if (!p.success || !Object.keys(p.data).length)
    return res.status(400).json({ error: "Invalid event details" });
  return res.json(await events.updateEvent(String(req.params.id), p.data));
});
export const remove = asyncHandler(async (req, res) => {
  await events.deleteEvent(String(req.params.id));
  return res.json({ message: "Event deleted" });
});
export const addSeats = asyncHandler(async (req, res) => {
  const p = z.number().int().min(1).safeParse(req.body.seats);
  if (!p.success)
    return res
      .status(400)
      .json({ error: "Seats must be a positive whole number" });
  return res.json(await events.addSeats(String(req.params.id), p.data));
});
