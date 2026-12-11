import mongoose from "mongoose";
import { Booking, Event } from "../models";
import { AppError } from "./errors";

export async function bookTickets(
  eventId: string,
  userId: string,
  tickets: number,
) {
  const session = await mongoose.startSession();
  let booking: any;
  try {
    await session.withTransaction(async () => {
      const event = await Event.findOneAndUpdate(
        {
          _id: eventId,
          deleted: false,
          date: { $gt: new Date() },
          seatsAvailable: { $gte: tickets },
        },
        { $inc: { seatsAvailable: -tickets } },
        { new: true, session },
      );
      if (!event) {
        const exists = await Event.exists({
          _id: eventId,
          deleted: false,
        }).session(session);
        throw new AppError(
          exists ? 400 : 404,
          exists
            ? "Event has started or insufficient seats"
            : "Event not found",
        );
      }
      [booking] = await Booking.create(
        [
          {
            user: userId,
            event: event._id,
            tickets,
            totalPrice: event.price * tickets,
          },
        ],
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
  return booking;
}
export async function listBookings(userId: string) {
  return Booking.find({ user: userId })
    .populate("event")
    .sort({ createdAt: -1 });
}
export async function cancelBooking(id: string, userId: string) {
  const session = await mongoose.startSession();
  let result: any;
  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findById(id).session(session);
      if (!booking) throw new AppError(404, "Booking not found");
      if (String(booking.user) !== userId)
        throw new AppError(403, "Only the owner can cancel");
      if (booking.status !== "confirmed")
        throw new AppError(400, "Booking is already cancelled");
      const event = await Event.findOneAndUpdate(
        { _id: booking.event, date: { $gt: new Date() } },
        { $inc: { seatsAvailable: booking.tickets } },
        { session },
      );
      if (!event)
        throw new AppError(400, "Event has started or no longer exists");
      booking.status = "cancelled";
      await booking.save({ session });
      result = booking;
    });
  } finally {
    await session.endSession();
  }
  return result;
}
