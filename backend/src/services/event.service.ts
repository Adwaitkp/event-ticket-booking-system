import mongoose from "mongoose";
import { Booking, Event } from "../models";
import { AppError } from "./errors";

export async function listEvents() {
  return Event.find({ deleted: false, date: { $gt: new Date() } }).sort({
    date: 1,
  });
}
export async function searchEvents(q: Record<string, unknown>) {
  const filter: any = { deleted: false, date: { $gt: new Date() } };
  for (const key of ["name", "venue", "category"])
    if (typeof q[key] === "string" && q[key])
      filter[key] = {
        $regex: q[key].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
  for (const [key, op] of [
    ["startDate", "$gte"],
    ["endDate", "$lte"],
  ] as const)
    if (q[key]) {
      const date = new Date(String(q[key]));
      if (isNaN(date.getTime())) throw new AppError(400, "Invalid date range");
      filter.date[op] = date;
    }
  for (const [key, op] of [
    ["minPrice", "$gte"],
    ["maxPrice", "$lte"],
  ] as const)
    if (q[key] !== undefined) {
      const n = Number(q[key]);
      if (!Number.isFinite(n) || n < 0)
        throw new AppError(400, "Invalid price range");
      (filter.price ||= {})[op] = n;
    }
  return Event.find(filter).sort({ date: 1 });
}
export async function createEvent(data: any) {
  return Event.create(data);
}
export async function updateEvent(id: string, data: any) {
  const event = await Event.findOneAndUpdate(
    { _id: id, deleted: false },
    data,
    { new: true, runValidators: true },
  );
  if (!event) throw new AppError(404, "Event not found");
  return event;
}
export async function addSeats(id: string, seats: number) {
  const event = await Event.findOneAndUpdate(
    { _id: id, deleted: false },
    { $inc: { seatsAvailable: seats } },
    { new: true },
  );
  if (!event) throw new AppError(404, "Event not found");
  return event;
}
export async function deleteEvent(id: string) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const event = await Event.findOneAndUpdate(
        { _id: id, deleted: false },
        { deleted: true },
        { session },
      );
      if (!event) throw new AppError(404, "Event not found");
      if (
        await Booking.exists({ event: id, status: "confirmed" }).session(
          session,
        )
      )
        throw new AppError(409, "Event has confirmed bookings");
    });
  } finally {
    await session.endSession();
  }
}
